import { verifyAdminPermission } from './admin-access-service';
import { ALLOWED_IMAGE_MIME_TYPES, compressImageFile } from './image-upload';
import { sanitizeExternalUrl, sanitizeTextInput } from './security';
import { isSupabaseConfigured, supabase } from './supabase';

export type StoreStockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export const STORE_CATEGORIES = [
  'Starter Kits',
  'Microcontrollers',
  'Sensors',
  'Motors & Drivers',
  'Modules',
  'Accessories',
] as const;

export interface StoreItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  priceInr: number;
  compareAtPriceInr?: number | null;
  stockStatus: StoreStockStatus;
  stockQty?: number | null;
  shortDescription: string;
  contentDetails: string;
  kitContents: string[];
  images: string[];
  isListed: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_STORE_KEY = 'netlistlab_store_items_v1';

function readLocalStore(): StoreItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_STORE_KEY);
    if (raw) return JSON.parse(raw) as StoreItem[];
  } catch {
    // Ignore storage errors
  }
  return [];
}

function writeLocalStore(items: StoreItem[]) {
  try {
    localStorage.setItem(STORAGE_STORE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function slugifyStoreTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function mapStoreRow(row: Record<string, unknown>): StoreItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    slug: String(row.slug ?? ''),
    category: String(row.category ?? 'Starter Kits'),
    priceInr: Number(row.price_inr ?? 0),
    compareAtPriceInr:
      row.compare_at_price_inr !== null && row.compare_at_price_inr !== undefined
        ? Number(row.compare_at_price_inr)
        : null,
    stockStatus: (row.stock_status as StoreStockStatus) || 'in_stock',
    stockQty:
      row.stock_qty !== null && row.stock_qty !== undefined
        ? Number(row.stock_qty)
        : null,
    shortDescription: String(row.short_description ?? ''),
    contentDetails: String(row.content_details ?? ''),
    kitContents: Array.isArray(row.kit_contents)
      ? row.kit_contents.map((s) => String(s))
      : [],
    images: Array.isArray(row.images) ? row.images.map((s) => String(s)) : [],
    isListed: Boolean(row.is_listed),
    isFeatured: Boolean(row.is_featured),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchListedStoreItems(): Promise<StoreItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('store_items')
        .select('*')
        .eq('is_listed', true)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map((row) => mapStoreRow(row as Record<string, unknown>));
      }
    } catch {
      // Fallback to local
    }
  }
  return readLocalStore().filter((item) => item.isListed);
}

export async function fetchAllStoreItemsAdmin(): Promise<StoreItem[]> {
  await verifyAdminPermission('can_manage_store');

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('store_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map((row) => mapStoreRow(row as Record<string, unknown>));
      }
    } catch {
      // Fallback
    }
  }
  return readLocalStore();
}

export async function uploadStoreImage(file: File): Promise<string> {
  await verifyAdminPermission('can_manage_store');

  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Store images must be 5 MB or smaller.');
  }

  const compressed = await compressImageFile(file);

  if (isSupabaseConfigured && supabase) {
    const ext = compressed.contentType.split('/')[1] || 'webp';
    const filePath = `items/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('store-images')
      .upload(filePath, compressed.blob, { upsert: false, contentType: compressed.contentType });

    if (error) {
      throw new Error(error.message || 'Unable to upload image to store-images.');
    }

    const { data: pubData } = supabase.storage.from('store-images').getPublicUrl(filePath);
    return pubData.publicUrl;
  }

  return compressed.dataUrl;
}

export async function saveStoreItemAction(input: {
  id?: string;
  title: string;
  slug?: string;
  category: string;
  priceInr: number;
  compareAtPriceInr?: number | null;
  stockStatus: StoreStockStatus;
  stockQty?: number | null;
  shortDescription: string;
  contentDetails: string;
  kitContents: string[];
  images: string[];
  isListed: boolean;
  isFeatured: boolean;
}): Promise<StoreItem[]> {
  const adminId = await verifyAdminPermission('can_manage_store');

  const title = sanitizeTextInput(input.title, 160);
  if (title.length < 2) throw new Error('Title must be at least 2 characters.');

  const baseSlug = slugifyStoreTitle(input.slug?.trim() || title) || `item-${Date.now()}`;
  const slug = input.id ? baseSlug : `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
  const category = sanitizeTextInput(input.category, 60) || 'Starter Kits';
  const priceInr = Math.max(0, Math.round(Number(input.priceInr) || 0));
  const compareAtPriceInr =
    input.compareAtPriceInr !== null &&
    input.compareAtPriceInr !== undefined &&
    Number.isFinite(input.compareAtPriceInr) &&
    input.compareAtPriceInr > 0
      ? Math.round(input.compareAtPriceInr)
      : null;
  const stockQty =
    input.stockQty !== null &&
    input.stockQty !== undefined &&
    Number.isFinite(input.stockQty) &&
    input.stockQty >= 0
      ? Math.round(input.stockQty)
      : null;
  const shortDescription = sanitizeTextInput(input.shortDescription, 300);
  const contentDetails = sanitizeTextInput(input.contentDetails, 12000);
  const kitContents = input.kitContents
    .map((s) => sanitizeTextInput(s, 140))
    .filter(Boolean);
  const images = input.images
    .map((url) =>
      url.startsWith('data:image/') ? url.trim() : sanitizeExternalUrl(url) ?? '',
    )
    .filter(Boolean);

  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { error } = await supabase
        .from('store_items')
        .update({
          title,
          slug: baseSlug,
          category,
          price_inr: priceInr,
          compare_at_price_inr: compareAtPriceInr,
          stock_status: input.stockStatus,
          stock_qty: stockQty,
          short_description: shortDescription,
          content_details: contentDetails,
          kit_contents: kitContents,
          images,
          is_listed: input.isListed,
          is_featured: input.isFeatured,
          updated_at: now,
        })
        .eq('id', input.id);

      if (error) throw new Error(error.message || 'Unable to update store item.');
    } else {
      const { error } = await supabase.from('store_items').insert({
        title,
        slug,
        category,
        price_inr: priceInr,
        compare_at_price_inr: compareAtPriceInr,
        stock_status: input.stockStatus,
        stock_qty: stockQty,
        short_description: shortDescription,
        content_details: contentDetails,
        kit_contents: kitContents,
        images,
        is_listed: input.isListed,
        is_featured: input.isFeatured,
        created_by: adminId,
        created_at: now,
        updated_at: now,
      });

      if (error) throw new Error(error.message || 'Unable to create store item.');
    }

    try {
      await supabase.from('admin_audit_logs').insert({
        actor_id: adminId,
        action: input.id ? 'store_item_update' : 'store_item_create',
        target_type: 'store_item',
        target_id: input.id ?? null,
        metadata: { title, category, priceInr, isListed: input.isListed },
      });
    } catch {
      // Non-fatal
    }

    return fetchAllStoreItemsAdmin();
  }

  const current = readLocalStore();
  const nextItem: StoreItem = {
    id: input.id ?? crypto.randomUUID(),
    title,
    slug: input.id ? baseSlug : slug,
    category,
    priceInr,
    compareAtPriceInr,
    stockStatus: input.stockStatus,
    stockQty,
    shortDescription,
    contentDetails,
    kitContents,
    images,
    isListed: input.isListed,
    isFeatured: input.isFeatured,
    createdAt: input.id
      ? current.find((c) => c.id === input.id)?.createdAt ?? now
      : now,
    updatedAt: now,
  };
  const updated = input.id
    ? current.map((c) => (c.id === input.id ? nextItem : c))
    : [nextItem, ...current];
  writeLocalStore(updated);
  return updated;
}

export async function toggleStoreItemListedAction(
  id: string,
  isListed: boolean,
): Promise<StoreItem[]> {
  await verifyAdminPermission('can_manage_store');

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('store_items')
      .update({ is_listed: isListed, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message || 'Unable to update listing status.');
    return fetchAllStoreItemsAdmin();
  }

  const updated = readLocalStore().map((item) =>
    item.id === id ? { ...item, isListed, updatedAt: new Date().toISOString() } : item,
  );
  writeLocalStore(updated);
  return updated;
}

export async function deleteStoreItemAction(item: StoreItem): Promise<StoreItem[]> {
  const adminId = await verifyAdminPermission('can_manage_store');

  if (isSupabaseConfigured && supabase) {
    for (const imgUrl of item.images) {
      if (imgUrl.includes('/storage/v1/object/public/store-images/')) {
        const objPath = imgUrl.split('/storage/v1/object/public/store-images/')[1];
        if (objPath) {
          await supabase.storage.from('store-images').remove([decodeURIComponent(objPath)]).catch(() => {});
        }
      }
    }

    const { error } = await supabase.from('store_items').delete().eq('id', item.id);
    if (error) throw new Error(error.message || 'Unable to delete store item.');

    try {
      await supabase.from('admin_audit_logs').insert({
        actor_id: adminId,
        action: 'delete_store_item',
        target_type: 'store_item',
        target_id: item.id,
        metadata: { title: item.title, slug: item.slug },
      });
    } catch {
      // Non-fatal
    }

    return fetchAllStoreItemsAdmin();
  }

  const updated = readLocalStore().filter((x) => x.id !== item.id);
  writeLocalStore(updated);
  return updated;
}
