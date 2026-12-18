import { getAuthenticatedUserId } from './auth-session';
import { isSupabaseConfigured, supabase } from './supabase';
import type { AdminPermissions, ProfileSummary } from './types';

export const PRIMARY_ADMIN_EMAIL = 'kuldeepkumarncc2dbn@gmail.com';

export type AdminPermissionKey = keyof AdminPermissions;

export const ADMIN_PERMISSION_OPTIONS: Array<{
  key: AdminPermissionKey;
  label: string;
  description: string;
}> = [
  {
    key: 'can_moderate_projects',
    label: 'Moderate Projects',
    description: 'Approve, reject, flag, feature, and delete submitted projects.',
  },
  {
    key: 'can_manage_banners',
    label: 'Manage Explore & News Banners',
    description: 'Configure Explore & News banners, custom ads, and banner images.',
  },
  {
    key: 'can_manage_news',
    label: 'Publish & Delete News',
    description: 'Publish, unpublish, and delete Engineering & Tech News articles.',
  },
  {
    key: 'can_manage_opportunities',
    label: 'Manage Opportunities (Jobs / Internships / Freelancing)',
    description: 'Post, edit, close, and delete Job, Internship, and Freelancing listings.',
  },
  {
    key: 'can_approve_mentors',
    label: 'Approve / Reject Mentors',
    description: 'Review mentor applications and approve or reject applicants.',
  },
  {
    key: 'can_view_analytics',
    label: 'View Data Matrix Analytics',
    description: 'Inspect aggregated page dwell times, traffic trends, and student search insights.',
  },
  {
    key: 'can_manage_store',
    label: 'Manage NetlistLab Store',
    description: 'Add, edit, list/delist, and delete NetlistLab Store components and kits.',
  },
];

export interface AdminAccessGrantItem {
  id: string;
  email: string;
  role: 'subadmin' | 'admin';
  permissions: AdminPermissions;
  userId?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_GRANTS_KEY = 'netlistlab_admin_access_grants_v1';

function readLocalGrants(): AdminAccessGrantItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_GRANTS_KEY);
    if (raw) return JSON.parse(raw) as AdminAccessGrantItem[];
  } catch {
    // Ignore storage errors
  }
  return [];
}

function writeLocalGrants(items: AdminAccessGrantItem[]) {
  try {
    localStorage.setItem(STORAGE_GRANTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function hasAnyAdminAccess(profile: ProfileSummary | null | undefined): boolean {
  if (!profile) return false;
  if (profile.role === 'admin' || profile.role === 'subadmin') return true;
  if (!profile.admin_permissions) return false;
  return Object.values(profile.admin_permissions).some((v) => v === true);
}

export function hasProfileAdminPermission(
  profile: ProfileSummary | null | undefined,
  permKey: AdminPermissionKey,
): boolean {
  if (!profile) return false;
  if (profile.role === 'admin') return true;
  return Boolean(profile.admin_permissions?.[permKey]);
}

export async function verifyFullAdminSession(): Promise<string> {
  const authUserId = await getAuthenticatedUserId();
  if (!authUserId) throw new Error('Authentication required.');

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('role, is_suspended')
      .eq('id', authUserId)
      .maybeSingle();

    if (error || data?.is_suspended || data?.role !== 'admin') {
      throw new Error('Full administrator privileges required.');
    }
  }
  return authUserId;
}

export async function verifyAdminPermission(permKey?: AdminPermissionKey): Promise<string> {
  const authUserId = await getAuthenticatedUserId();
  if (!authUserId) throw new Error('Authentication required.');

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('role, admin_permissions, is_suspended')
      .eq('id', authUserId)
      .maybeSingle();

    if (error || data?.is_suspended) {
      throw new Error('Account is suspended or unauthorized.');
    }

    if (data?.role === 'admin') return authUserId;

    if (permKey) {
      const perms = (data?.admin_permissions as AdminPermissions | null) ?? {};
      if (perms[permKey] === true) return authUserId;
    }

    throw new Error('Insufficient admin permissions for this action.');
  }

  return authUserId;
}

function mapGrantRow(row: Record<string, unknown>): AdminAccessGrantItem {
  return {
    id: String(row.id),
    email: String(row.email).toLowerCase(),
    role: (row.role as 'subadmin' | 'admin') ?? 'subadmin',
    permissions: (row.permissions as AdminPermissions) ?? {},
    userId: row.user_id ? String(row.user_id) : null,
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchAdminAccessGrants(): Promise<AdminAccessGrantItem[]> {
  await verifyFullAdminSession();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('admin_access_grants')
      .select('id, email, role, permissions, user_id, is_active, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data.map((r) => mapGrantRow(r as Record<string, unknown>));
    }
  }

  return readLocalGrants();
}

export async function grantAdminAccessAction(input: {
  email: string;
  permissions: AdminPermissions;
}): Promise<AdminAccessGrantItem[]> {
  const adminId = await verifyFullAdminSession();

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Please enter a valid Email ID.');
  }

  if (normalizedEmail === PRIMARY_ADMIN_EMAIL) {
    throw new Error('Primary owner admin cannot be modified or revoked.');
  }

  const hasAnyPerm = Object.values(input.permissions).some(Boolean);
  if (!hasAnyPerm) {
    throw new Error('Select at least one permission to grant.');
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  if (isSupabaseConfigured && supabase) {
    // Check if a profile already exists for this email so we can mark Active immediately
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .ilike('email', normalizedEmail)
      .maybeSingle();

    const { error } = await supabase.from('admin_access_grants').upsert(
      {
        email: normalizedEmail,
        role: 'subadmin',
        permissions: input.permissions,
        granted_by: adminId,
        user_id: existingProfile?.id ?? null,
        is_active: true,
        updated_at: now,
      },
      { onConflict: 'email' },
    );

    if (error) throw new Error(error.message || 'Unable to grant admin access.');

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'admin_access:grant',
      target_type: 'admin_access_grant',
      target_id: normalizedEmail,
      details: { permissions: input.permissions },
    });
  }

  const current = readLocalGrants();
  const existingIdx = current.findIndex((g) => g.email === normalizedEmail);
  const nextItem: AdminAccessGrantItem = {
    id: existingIdx >= 0 ? current[existingIdx]!.id : id,
    email: normalizedEmail,
    role: 'subadmin',
    permissions: input.permissions,
    userId: existingIdx >= 0 ? current[existingIdx]!.userId : null,
    isActive: true,
    createdAt: existingIdx >= 0 ? current[existingIdx]!.createdAt : now,
    updatedAt: now,
  };
  const next =
    existingIdx >= 0
      ? current.map((g, i) => (i === existingIdx ? nextItem : g))
      : [nextItem, ...current];
  writeLocalGrants(next);

  return fetchAdminAccessGrants();
}

export async function updateAdminGrantPermissionsAction(
  id: string,
  permissions: AdminPermissions,
): Promise<AdminAccessGrantItem[]> {
  const adminId = await verifyFullAdminSession();
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data: target } = await supabase
      .from('admin_access_grants')
      .select('email')
      .eq('id', id)
      .maybeSingle();

    if (target?.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
      throw new Error('Primary owner admin cannot be modified or revoked.');
    }

    const { error } = await supabase
      .from('admin_access_grants')
      .update({ permissions, updated_at: now })
      .eq('id', id);

    if (error) throw new Error(error.message || 'Unable to update permissions.');

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'admin_access:update',
      target_type: 'admin_access_grant',
      target_id: target?.email ?? id,
      details: { permissions },
    });
  }

  const next = readLocalGrants().map((g) =>
    g.id === id ? { ...g, permissions, updatedAt: now } : g,
  );
  writeLocalGrants(next);
  return fetchAdminAccessGrants();
}

export async function revokeAdminAccessAction(id: string): Promise<AdminAccessGrantItem[]> {
  const adminId = await verifyFullAdminSession();

  if (isSupabaseConfigured && supabase) {
    const { data: target } = await supabase
      .from('admin_access_grants')
      .select('email')
      .eq('id', id)
      .maybeSingle();

    if (target?.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
      throw new Error('Primary owner admin cannot be modified or revoked.');
    }

    const { error } = await supabase.from('admin_access_grants').delete().eq('id', id);
    if (error) throw new Error(error.message || 'Unable to revoke access.');

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'admin_access:revoke',
      target_type: 'admin_access_grant',
      target_id: target?.email ?? id,
      details: {},
    });
  }

  const next = readLocalGrants().filter((g) => g.id !== id && g.email !== PRIMARY_ADMIN_EMAIL);
  writeLocalGrants(next);
  return fetchAdminAccessGrants();
}
