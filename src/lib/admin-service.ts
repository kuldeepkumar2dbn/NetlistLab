import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import { verifyAdminPermission, type AdminPermissionKey } from './admin-access-service';
import { getAuthenticatedUserId } from './auth-session';
import { sanitizeExternalUrl, sanitizeTextInput } from './security';
import { isSupabaseConfigured, supabase } from './supabase';

export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'flagged';
export type BannerSlot = 'notice_bar' | 'trending_marquee' | 'promo_banner';

export interface AdminProjectItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  authorUsername: string;
  categoryName: string;
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  isFeatured: boolean;
  featuredOrder: number;
  isDemo: boolean;
  liveUrl?: string | null;
  videoUrl?: string | null;
  bomCount: number;
  createdAt: string;
}

export interface SiteBannerItem {
  id: string;
  slot: BannerSlot;
  isActive: boolean;
  message: string;
  ctaLabel?: string;
  ctaUrl?: string;
  updatedAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

const STORAGE_MODERATION_KEY = 'netlistlab_admin_moderation_v1';
const STORAGE_BANNERS_KEY = 'netlistlab_site_banners_v1';
const STORAGE_AUDIT_KEY = 'netlistlab_admin_audit_v1';

const DEFAULT_BANNERS: SiteBannerItem[] = [
  {
    id: 'banner-notice',
    slot: 'notice_bar',
    isActive: true,
    message:
      'NetlistLab Hardware Showcase Challenge — Submit your ESP32, STM32, or Arduino build with a Wokwi or 100 MB Demo Video.',
    ctaLabel: 'Submit Build',
    ctaUrl: '/submit',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'banner-trending',
    slot: 'trending_marquee',
    isActive: true,
    message: 'Featured Engineering Builds & Interactive Circuit Simulations',
    ctaLabel: 'Explore All',
    ctaUrl: '/explore',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'banner-promo',
    slot: 'promo_banner',
    isActive: false,
    message:
      'Wokwi & Tinkercad Live Embeds are active — link interactive simulations directly in your project docs.',
    ctaLabel: 'Try It Now',
    ctaUrl: '/submit',
    updatedAt: new Date().toISOString(),
  },
];

export async function verifyAdminSession(permKey?: AdminPermissionKey): Promise<string> {
  if (permKey) {
    return verifyAdminPermission(permKey);
  }
  const authUserId = await getAuthenticatedUserId();
  if (!authUserId) {
    throw new Error('Authentication required.');
  }
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUserId)
      .maybeSingle();
    if (error || data?.role !== 'admin') {
      throw new Error('Administrator privileges required.');
    }
  }
  return authUserId;
}

function readLocalModeration(): Record<
  string,
  { status: ModerationStatus; note?: string; isFeatured?: boolean; featuredOrder?: number; deleted?: boolean }
> {
  try {
    const raw = localStorage.getItem(STORAGE_MODERATION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalModeration(data: ReturnType<typeof readLocalModeration>) {
  try {
    localStorage.setItem(STORAGE_MODERATION_KEY, JSON.stringify(data));
  } catch {
    // Ignore
  }
}

function appendLocalAudit(entry: Omit<AdminAuditLogItem, 'id' | 'createdAt'>) {
  try {
    const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
    const list: AdminAuditLogItem[] = raw ? JSON.parse(raw) : [];
    list.unshift({
      ...entry,
      id: `audit-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(STORAGE_AUDIT_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore
  }
}

export async function fetchAdminProjects(): Promise<AdminProjectItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, slug, title, summary, moderation_status, moderation_note, is_featured, featured_order, is_demo, live_url, created_at')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          slug: String(row.slug),
          title: String(row.title),
          summary: String(row.summary ?? ''),
          authorUsername: 'builder',
          categoryName: 'Project',
          moderationStatus: (row.moderation_status as ModerationStatus) || 'pending',
          moderationNote: row.moderation_note ? String(row.moderation_note) : undefined,
          isFeatured: Boolean(row.is_featured),
          featuredOrder: Number(row.featured_order ?? 0),
          isDemo: Boolean(row.is_demo),
          liveUrl: row.live_url ? String(row.live_url) : null,
          bomCount: 0,
          createdAt: String(row.created_at),
        }));
      }
    } catch {
      // Fallback to local sample catalog
    }
  }

  const overrides = readLocalModeration();
  return SAMPLE_PROJECTS.filter((p) => !overrides[p.id]?.deleted).map((p, idx) => {
    const ov = overrides[p.id];
    const defaultStatus: ModerationStatus =
      p.status === 'published' ? 'approved' : p.status === 'rejected' ? 'rejected' : 'pending';
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      authorUsername: p.author.username,
      categoryName: p.category.name,
      moderationStatus: ov?.status ?? defaultStatus,
      moderationNote: ov?.note,
      isFeatured: ov?.isFeatured ?? idx < 3,
      featuredOrder: ov?.featuredOrder ?? idx,
      isDemo: true,
      liveUrl: p.live_url,
      videoUrl: p.universal_metadata?.videoUrl ?? null,
      bomCount: p.universal_metadata?.bom?.length ?? 0,
      createdAt: p.published_at,
    };
  });
}

export async function moderateProjectAction(
  projectId: string,
  status: ModerationStatus,
  note?: string,
): Promise<void> {
  const adminId = await verifyAdminSession('can_moderate_projects');
  const safeNote = note ? sanitizeTextInput(note, 500) : undefined;

  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('projects')
      .update({
        moderation_status: status,
        moderation_note: safeNote ?? null,
        moderated_by: adminId,
        moderated_at: new Date().toISOString(),
        status: status === 'approved' ? 'published' : status === 'rejected' ? 'rejected' : 'pending_review',
      })
      .eq('id', projectId);

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: `moderation:${status}`,
      target_type: 'project',
      target_id: projectId,
      details: { note: safeNote ?? null },
    });
  }

  const overrides = readLocalModeration();
  overrides[projectId] = { ...overrides[projectId], status, note: safeNote };
  writeLocalModeration(overrides);
  appendLocalAudit({
    adminId,
    action: `moderation:${status}`,
    targetType: 'project',
    targetId: projectId,
    details: { note: safeNote ?? null },
  });
}

export async function toggleFeaturedProjectAction(
  projectId: string,
  isFeatured: boolean,
): Promise<void> {
  const adminId = await verifyAdminSession('can_moderate_projects');

  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('projects')
      .update({ is_featured: isFeatured })
      .eq('id', projectId);

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: isFeatured ? 'project:feature' : 'project:unfeature',
      target_type: 'project',
      target_id: projectId,
      details: { isFeatured },
    });
  }

  const overrides = readLocalModeration();
  const current = overrides[projectId] ?? { status: 'approved' as ModerationStatus };
  overrides[projectId] = { ...current, isFeatured };
  writeLocalModeration(overrides);
  appendLocalAudit({
    adminId,
    action: isFeatured ? 'project:feature' : 'project:unfeature',
    targetType: 'project',
    targetId: projectId,
    details: { isFeatured },
  });
}

export async function reorderFeaturedProjectsAction(
  orderedIds: string[],
): Promise<void> {
  const adminId = await verifyAdminSession('can_moderate_projects');

  const sb = supabase;
  if (isSupabaseConfigured && sb) {
    await Promise.all(
      orderedIds.map((id, idx) =>
        sb
          .from('projects')
          .update({ featured_order: idx })
          .eq('id', id),
      ),
    );
    await sb.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'project:reorder_featured',
      target_type: 'project',
      target_id: orderedIds.join(','),
      details: { count: orderedIds.length },
    });
  }

  const overrides = readLocalModeration();
  orderedIds.forEach((id, idx) => {
    const current = overrides[id] ?? { status: 'approved' as ModerationStatus, isFeatured: true };
    overrides[id] = { ...current, isFeatured: true, featuredOrder: idx };
  });
  writeLocalModeration(overrides);
  appendLocalAudit({
    adminId,
    action: 'project:reorder_featured',
    targetType: 'project',
    targetId: `${orderedIds.length} featured items`,
    details: { orderedIds },
  });
}

export async function deleteAdminProjectAction(projectId: string): Promise<void> {
  const adminId = await verifyAdminSession('can_moderate_projects');

  if (isSupabaseConfigured && supabase) {
    await supabase.from('projects').delete().eq('id', projectId);
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'project:delete',
      target_type: 'project',
      target_id: projectId,
      details: {},
    });
  }

  const overrides = readLocalModeration();
  overrides[projectId] = { status: 'rejected', deleted: true };
  writeLocalModeration(overrides);
  appendLocalAudit({
    adminId,
    action: 'project:delete',
    targetType: 'project',
    targetId: projectId,
    details: {},
  });
}

export async function fetchSiteBanners(): Promise<SiteBannerItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_banners')
        .select('id, slot, is_active, message, cta_label, cta_url, updated_at')
        .order('slot', { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          slot: row.slot as BannerSlot,
          isActive: Boolean(row.is_active),
          message: String(row.message),
          ctaLabel: row.cta_label ? String(row.cta_label) : undefined,
          ctaUrl: row.cta_url ? String(row.cta_url) : undefined,
          updatedAt: String(row.updated_at),
        }));
      }
    } catch {
      // Fallback
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_BANNERS_KEY);
    if (raw) return JSON.parse(raw) as SiteBannerItem[];
  } catch {
    // Ignore
  }
  return DEFAULT_BANNERS;
}

export async function updateSiteBannerAction(
  slot: BannerSlot,
  updates: { isActive: boolean; message: string; ctaLabel?: string; ctaUrl?: string },
): Promise<SiteBannerItem[]> {
  const adminId = await verifyAdminSession('can_manage_banners');
  const safeMessage = sanitizeTextInput(updates.message, 260);
  const safeCtaLabel = updates.ctaLabel ? sanitizeTextInput(updates.ctaLabel, 40) : undefined;
  const rawUrl = updates.ctaUrl?.trim() ?? '';
  const safeCtaUrl =
    rawUrl.startsWith('/') && !rawUrl.startsWith('//')
      ? rawUrl
      : (sanitizeExternalUrl(rawUrl) ?? undefined);

  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('site_banners')
      .upsert(
        {
          slot,
          is_active: updates.isActive,
          message: safeMessage,
          cta_label: safeCtaLabel ?? null,
          cta_url: safeCtaUrl ?? null,
          updated_by: adminId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'slot' },
      );

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'banner:update',
      target_type: 'site_banner',
      target_id: slot,
      details: { isActive: updates.isActive, message: safeMessage },
    });
  }

  const current = await fetchSiteBanners();
  const next = current.map((b) =>
    b.slot === slot
      ? {
          ...b,
          isActive: updates.isActive,
          message: safeMessage,
          ctaLabel: safeCtaLabel,
          ctaUrl: safeCtaUrl,
          updatedAt: new Date().toISOString(),
        }
      : b,
  );
  try {
    localStorage.setItem(STORAGE_BANNERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  appendLocalAudit({
    adminId,
    action: 'banner:update',
    targetType: 'site_banner',
    targetId: slot,
    details: { isActive: updates.isActive },
  });
  return next;
}

export async function fetchAdminAuditLogs(): Promise<AdminAuditLogItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('admin_audit_logs')
        .select('id, admin_id, action, target_type, target_id, details, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          adminId: String(row.admin_id ?? 'admin'),
          action: String(row.action),
          targetType: String(row.target_type),
          targetId: String(row.target_id),
          details: (row.details as Record<string, unknown>) ?? {},
          createdAt: String(row.created_at),
        }));
      }
    } catch {
      // Fallback
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
    return raw ? (JSON.parse(raw) as AdminAuditLogItem[]) : [];
  } catch {
    return [];
  }
}
