import { getPublishedProjects } from '../features/projects/projectService';
import { verifyAdminPermission } from './admin-access-service';
import { compressImageFile, validateImageFile } from './image-upload';
import { sanitizeExternalUrl, sanitizeTextInput } from './security';
import { isSupabaseConfigured, supabase } from './supabase';

export type BannerPlacement = 'explore' | 'news';
export type PlacementBannerType =
  | 'auto_trending'
  | 'auto_latest_news'
  | 'manual_project'
  | 'custom_ad';

export interface PlacementBannerItem {
  id: string;
  placement: BannerPlacement;
  bannerType: PlacementBannerType;
  projectId?: string | null;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  linkUrl?: string;
  ctaLabel?: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface TrendingProject24hItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  thumbnailUrl?: string | null;
  viewCount: number;
  views24hCount: number;
  ratingAvg: number;
}

export const BANNER_IMAGES_BUCKET = 'banner-images';
const STORAGE_PLACEMENT_BANNERS_KEY = 'netlistlab_placement_banners_v1';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | undefined | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

function isAutoFeedBannerType(bannerType: PlacementBannerType): boolean {
  return bannerType === 'auto_trending' || bannerType === 'auto_latest_news';
}

const DEFAULT_PLACEMENT_BANNERS: PlacementBannerItem[] = [
  {
    id: 'explore-auto-trending',
    placement: 'explore',
    bannerType: 'auto_trending',
    title: 'Trending in Last 24 Hours',
    subtitle: 'Auto-curated top viewed builds',
    isActive: true,
    sortOrder: 0,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'news-auto-latest',
    placement: 'news',
    bannerType: 'auto_latest_news',
    title: 'Latest Engineering & Tech News',
    subtitle: 'Auto-curated newly added briefs',
    isActive: true,
    sortOrder: 0,
    updatedAt: new Date().toISOString(),
  },
];

function readLocalPlacementBanners(): PlacementBannerItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_PLACEMENT_BANNERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlacementBannerItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PLACEMENT_BANNERS;
}

function writeLocalPlacementBanners(items: PlacementBannerItem[]) {
  try {
    localStorage.setItem(STORAGE_PLACEMENT_BANNERS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function sanitizeBannerDestinationUrl(rawUrl: string | undefined | null): string | undefined {
  const trimmed = rawUrl?.trim() ?? '';
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed) ?? undefined;
}

export async function fetchPlacementBanners(
  placement?: BannerPlacement,
): Promise<PlacementBannerItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('site_banners')
        .select('id, placement, banner_type, project_id, title, subtitle, message, image_url, link_url, cta_label, cta_url, is_active, sort_order, updated_at')
        .is('slot', null)
        .order('sort_order', { ascending: true })
        .order('updated_at', { ascending: false });

      if (placement) {
        query = query.eq('placement', placement);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          placement: (row.placement as BannerPlacement) ?? 'explore',
          bannerType: (row.banner_type as PlacementBannerType) ?? 'custom_ad',
          projectId: row.project_id ? String(row.project_id) : null,
          title: String(row.title || row.message || ''),
          subtitle: row.subtitle ? String(row.subtitle) : undefined,
          imageUrl: row.image_url ? String(row.image_url) : undefined,
          linkUrl: row.link_url ? String(row.link_url) : row.cta_url ? String(row.cta_url) : undefined,
          ctaLabel: row.cta_label ? String(row.cta_label) : undefined,
          isActive: Boolean(row.is_active),
          sortOrder: Number(row.sort_order ?? 0),
          updatedAt: String(row.updated_at ?? new Date().toISOString()),
        }));
      }
    } catch {
      // Fall back to local storage
    }
  }

  const all = readLocalPlacementBanners();
  const filtered = placement ? all.filter((b) => b.placement === placement) : all;
  return [...filtered].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function savePlacementBannerAction(
  input: Omit<PlacementBannerItem, 'id' | 'updatedAt'> & { id?: string },
): Promise<PlacementBannerItem[]> {
  const adminId = await verifyAdminPermission('can_manage_banners');

  const cleanTitle = sanitizeTextInput(input.title, 120);
  if (!cleanTitle) {
    throw new Error('Banner title is required.');
  }
  const cleanSubtitle = input.subtitle ? sanitizeTextInput(input.subtitle, 220) : undefined;
  const cleanCtaLabel = input.ctaLabel ? sanitizeTextInput(input.ctaLabel, 40) : undefined;
  const safeLinkUrl = sanitizeBannerDestinationUrl(input.linkUrl);

  if (input.linkUrl?.trim() && !safeLinkUrl) {
    throw new Error('Destination Link URL must be an internal /path or a valid https:// URL.');
  }

  const safeImageUrl =
    input.imageUrl?.trim() &&
    (input.imageUrl.startsWith('data:image/') || sanitizeExternalUrl(input.imageUrl))
      ? input.imageUrl.trim()
      : undefined;

  const now = new Date().toISOString();
  const isAuto = isAutoFeedBannerType(input.bannerType);
  let id = isValidUuid(input.id) ? input.id : crypto.randomUUID();
  let isUpdate = isValidUuid(input.id);

  if (isSupabaseConfigured && supabase) {
    // For auto-feed banners, always identify the DB row by (placement, banner_type)
    // instead of ever passing a non-UUID string like "news-auto-latest" into `id`.
    if (isAuto && !isValidUuid(input.id)) {
      const { data: existingAuto } = await supabase
        .from('site_banners')
        .select('id')
        .is('slot', null)
        .eq('placement', input.placement)
        .eq('banner_type', input.bannerType)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingAuto?.id && isValidUuid(String(existingAuto.id))) {
        id = String(existingAuto.id);
        isUpdate = true;
      }
    }

    const basePayload = {
      slot: null,
      placement: input.placement,
      banner_type: input.bannerType,
      project_id: isValidUuid(input.projectId) ? input.projectId : null,
      title: cleanTitle,
      subtitle: cleanSubtitle ?? null,
      message: cleanSubtitle || cleanTitle,
      image_url: safeImageUrl ?? null,
      link_url: safeLinkUrl ?? null,
      cta_label: cleanCtaLabel ?? null,
      cta_url: safeLinkUrl ?? null,
      is_active: input.isActive,
      sort_order: input.sortOrder,
      updated_by: adminId,
      updated_at: now,
    };

    if (isUpdate) {
      const { error } = await supabase
        .from('site_banners')
        .update(basePayload)
        .eq('id', id);
      if (error) {
        throw new Error(error.message || 'Unable to update banner.');
      }
    } else {
      const { data: inserted, error } = await supabase
        .from('site_banners')
        .insert({ id, ...basePayload })
        .select('id')
        .single();
      if (error) {
        throw new Error(error.message || 'Unable to save banner.');
      }
      if (inserted?.id) {
        id = String(inserted.id);
      }
    }

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: isUpdate ? 'banner:update_slide' : 'banner:create_slide',
      target_type: 'site_banner',
      target_id: id,
      details: { placement: input.placement, bannerType: input.bannerType, title: cleanTitle },
    });
  }

  const current = readLocalPlacementBanners();
  const nextItem: PlacementBannerItem = {
    id,
    placement: input.placement,
    bannerType: input.bannerType,
    projectId: isValidUuid(input.projectId) ? input.projectId : null,
    title: cleanTitle,
    subtitle: cleanSubtitle,
    imageUrl: safeImageUrl,
    linkUrl: safeLinkUrl,
    ctaLabel: cleanCtaLabel,
    isActive: input.isActive,
    sortOrder: input.sortOrder,
    updatedAt: now,
  };

  const exists = current.some(
    (b) =>
      b.id === id ||
      (isAuto && b.placement === input.placement && b.bannerType === input.bannerType),
  );
  const next = exists
    ? current.map((b) =>
        b.id === id ||
        (isAuto && b.placement === input.placement && b.bannerType === input.bannerType)
          ? nextItem
          : b,
      )
    : [...current, nextItem];

  writeLocalPlacementBanners(next);
  return next.filter((b) => b.placement === input.placement).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function deletePlacementBannerAction(
  id: string,
  placement: BannerPlacement,
): Promise<PlacementBannerItem[]> {
  const adminId = await verifyAdminPermission('can_manage_banners');

  if (isSupabaseConfigured && supabase && isValidUuid(id)) {
    await supabase.from('site_banners').delete().eq('id', id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'banner:delete_slide',
      target_type: 'site_banner',
      target_id: id,
      details: { placement },
    });
  }

  const next = readLocalPlacementBanners().filter((b) => b.id !== id);
  writeLocalPlacementBanners(next);
  return next.filter((b) => b.placement === placement).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function reorderPlacementBannersAction(
  placement: BannerPlacement,
  orderedIds: string[],
): Promise<PlacementBannerItem[]> {
  const adminId = await verifyAdminPermission('can_manage_banners');

  const sb = supabase;
  if (isSupabaseConfigured && sb) {
    await Promise.all(
      orderedIds
        .filter((id) => isValidUuid(id))
        .map((id, idx) =>
          sb.from('site_banners').update({ sort_order: idx }).eq('id', id),
        ),
    );
    await sb.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'banner:reorder_slides',
      target_type: 'site_banner',
      target_id: placement,
      details: { count: orderedIds.length },
    });
  }

  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  const next = readLocalPlacementBanners().map((b) =>
    b.placement === placement && orderMap.has(b.id)
      ? { ...b, sortOrder: orderMap.get(b.id)! }
      : b,
  );
  writeLocalPlacementBanners(next);
  return next.filter((b) => b.placement === placement).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function uploadBannerImage(file: File): Promise<string> {
  await verifyAdminPermission('can_manage_banners');

  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const { blob, dataUrl, contentType } = await compressImageFile(file, 1600, 0.85);
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `banners/${crypto.randomUUID()}.${ext}`;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.storage
      .from(BANNER_IMAGES_BUCKET)
      .upload(filePath, blob, {
        contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || 'Failed to upload banner image.');
    }

    const { data: pub } = supabase.storage.from(BANNER_IMAGES_BUCKET).getPublicUrl(filePath);
    if (pub?.publicUrl) {
      return pub.publicUrl;
    }
  }

  return dataUrl;
}

const NEWS_IMAGES_BUCKET = 'news-images';
const INLINE_NEWS_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const MAX_INLINE_NEWS_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadInlineNewsImage(file: File): Promise<string> {
  await verifyAdminPermission('can_manage_news');

  if (!INLINE_NEWS_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only PNG, JPG, WebP, and GIF images are supported.');
  }
  if (file.size > MAX_INLINE_NEWS_IMAGE_BYTES) {
    throw new Error('Inline image must be 5 MB or smaller.');
  }

  const isGif = file.type === 'image/gif';
  const ext = isGif
    ? 'gif'
    : file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
        ? 'webp'
        : 'jpg';
  const filePath = `inline/${crypto.randomUUID()}.${ext}`;

  let uploadBlob: Blob = file;
  let uploadContentType = file.type;
  let fallbackDataUrl = '';

  if (!isGif) {
    const compressed = await compressImageFile(file, 1600, 0.85);
    uploadBlob = compressed.blob;
    uploadContentType = compressed.contentType;
    fallbackDataUrl = compressed.dataUrl;
  } else {
    fallbackDataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  if (isSupabaseConfigured && supabase) {
    // 1. Primary path: server-side Edge Function using service-role key
    //    (verifies admin OR subadmin with can_manage_news === true, bypasses Storage RLS).
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    if (supabaseUrl && supabaseAnonKey && accessToken) {
      try {
        const formData = new FormData();
        formData.append('file', uploadBlob, `inline.${ext}`);
        const res = await fetch(`${supabaseUrl}/functions/v1/news-upload-image`, {
          method: 'POST',
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${accessToken}`,
          },
          body: formData,
        });

        if (res.ok) {
          const json = (await res.json()) as { url?: string };
          if (json.url) return json.url;
        } else if (res.status === 401 || res.status === 403 || res.status === 400) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || 'Not authorized to upload news images.');
        }
      } catch (err) {
        if (err instanceof Error && /not authorized|forbidden|only png|5 mb|invalid/i.test(err.message)) {
          throw err;
        }
        // Fall through to direct Storage upload if Edge Function isn't deployed yet
      }
    }

    // 2. Fallback: direct upload to public 'news-images' bucket (protected by migration 024 RLS)
    const { error } = await supabase.storage
      .from(NEWS_IMAGES_BUCKET)
      .upload(filePath, uploadBlob, {
        contentType: uploadContentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(
        error.message ||
          'Failed to upload inline image. Run migration 024 or deploy the news-upload-image Edge Function.',
      );
    }

    const { data: pub } = supabase.storage.from(NEWS_IMAGES_BUCKET).getPublicUrl(filePath);
    if (pub?.publicUrl) {
      return pub.publicUrl;
    }
  }

  if (!fallbackDataUrl) {
    throw new Error('Unable to read image file.');
  }
  return fallbackDataUrl;
}

export async function recordProjectView(projectId: string): Promise<void> {
  if (!projectId || !isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.rpc('increment_project_view', {
      target_project_id: projectId,
    });
    if (error) {
      await supabase.from('project_views').insert({ project_id: projectId });
    }
  } catch {
    // Never fail page load on view-tracking errors
  }
}

export async function fetchTrendingProjects24h(limit = 6): Promise<TrendingProject24hItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('get_trending_projects_24h', {
        limit_count: limit,
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          slug: String(row.slug),
          title: String(row.title),
          summary: String(row.summary ?? ''),
          thumbnailUrl: row.thumbnail_url ? String(row.thumbnail_url) : null,
          viewCount: Number(row.view_count ?? 0),
          views24hCount: Number(row.views_24h_count ?? 0),
          ratingAvg: Number(row.rating_avg ?? 0),
        }));
      }

      // Direct table query fallback sorted by views_24h, view_count, created_at DESC
      const { data: rows, error: queryErr } = await supabase
        .from('projects')
        .select('id, slug, title, summary, view_count, views_24h, rating_avg, created_at')
        .eq('moderation_status', 'approved')
        .order('views_24h', { ascending: false })
        .order('view_count', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit);

      if (!queryErr && Array.isArray(rows) && rows.length > 0) {
        return rows.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          slug: String(row.slug),
          title: String(row.title),
          summary: String(row.summary ?? ''),
          thumbnailUrl: null,
          viewCount: Number(row.view_count ?? 0),
          views24hCount: Number(row.views_24h ?? row.view_count ?? 0),
          ratingAvg: Number(row.rating_avg ?? 0),
        }));
      }
    } catch {
      // Fall back to local catalog
    }
  }

  const { items } = getPublishedProjects({ sort: 'trending', pageSize: limit });
  return items.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    thumbnailUrl: p.thumbnail_url,
    viewCount: p.view_count ?? 0,
    views24hCount: p.view_count ?? 0,
    ratingAvg: p.rating_avg ?? 0,
  }));
}
