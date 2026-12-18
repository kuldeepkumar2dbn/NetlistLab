import { verifyAdminPermission, type AdminPermissionKey } from './admin-access-service';
import { isSupabaseConfigured, supabase } from './supabase';

export type AdminContentEntityType = 'project' | 'news' | 'opportunity' | 'mentor' | 'banner';

const ENTITY_CONFIG: Record<
  AdminContentEntityType,
  { table: string; perm: AdminPermissionKey; auditAction: string }
> = {
  project: { table: 'projects', perm: 'can_moderate_projects', auditAction: 'delete_project' },
  news: { table: 'news', perm: 'can_manage_news', auditAction: 'delete_news' },
  opportunity: { table: 'opportunities', perm: 'can_manage_opportunities', auditAction: 'delete_opportunity' },
  mentor: { table: 'mentor_applications', perm: 'can_approve_mentors', auditAction: 'delete_mentor' },
  banner: { table: 'site_banners', perm: 'can_manage_banners', auditAction: 'delete_banner' },
};

export async function deleteAdminContent(
  entityType: AdminContentEntityType,
  targetId: string,
  title?: string,
): Promise<void> {
  const cfg = ENTITY_CONFIG[entityType];
  const actorId = await verifyAdminPermission(cfg.perm);

  if (!isSupabaseConfigured || !supabase) return;

  // Prefer unified server-side Edge Function (handles storage cleanup + audit log)
  const { data, error: fnError } = await supabase.functions
    .invoke('admin-actions', {
      body: {
        action: 'delete_content',
        entityType,
        targetId,
      },
    })
    .catch(() => ({ data: null, error: new Error('Edge function unavailable') }));

  if (!fnError && (data as { ok?: boolean } | null)?.ok) {
    return;
  }

  // Fallback to direct RLS-protected DELETE + audit log if Edge Function is not deployed
  const { error } = await supabase.from(cfg.table).delete().eq('id', targetId);
  if (error) {
    throw new Error(error.message || `Failed to delete ${entityType}.`);
  }

  try {
    await supabase.from('admin_audit_logs').insert({
      actor_id: actorId,
      action: cfg.auditAction,
      target_type: entityType,
      target_id: targetId,
      metadata: { title: title ?? null },
    });
  } catch {
    // Non-fatal if audit log insert fails
  }
}

export async function bulkDeleteDemoContent(entity: 'projects' | 'news'): Promise<number> {
  const perm: AdminPermissionKey = entity === 'projects' ? 'can_moderate_projects' : 'can_manage_news';
  const actorId = await verifyAdminPermission(perm);

  if (!isSupabaseConfigured || !supabase) return 0;

  const { data, error: fnError } = await supabase.functions
    .invoke('admin-actions', {
      body: {
        action: 'bulk_delete_demo',
        entity,
      },
    })
    .catch(() => ({ data: null, error: new Error('Edge function unavailable') }));

  if (!fnError && (data as { ok?: boolean } | null)?.ok) {
    return Number((data as { deletedCount?: number }).deletedCount ?? 0);
  }

  // Fallback to direct RLS-protected DELETE WHERE is_demo = true
  const { data: deletedRows, error } = await supabase
    .from(entity)
    .delete()
    .eq('is_demo', true)
    .select('id');

  if (error) {
    throw new Error(error.message || `Failed to delete demo ${entity}.`);
  }

  const deletedCount = deletedRows?.length ?? 0;

  try {
    await supabase.from('admin_audit_logs').insert({
      actor_id: actorId,
      action: `bulk_delete_demo_${entity}`,
      target_type: entity,
      target_id: null,
      metadata: { deleted_count: deletedCount },
    });
  } catch {
    // Non-fatal
  }

  return deletedCount;
}

export async function toggleDemoFlagAction(
  entity: 'projects' | 'news',
  targetId: string,
  isDemo: boolean,
): Promise<void> {
  const perm: AdminPermissionKey = entity === 'projects' ? 'can_moderate_projects' : 'can_manage_news';
  const actorId = await verifyAdminPermission(perm);

  if (!isSupabaseConfigured || !supabase) return;

  const { data, error: fnError } = await supabase.functions
    .invoke('admin-actions', {
      body: {
        action: 'toggle_demo_flag',
        entity,
        targetId,
        isDemo,
      },
    })
    .catch(() => ({ data: null, error: new Error('Edge function unavailable') }));

  if (!fnError && (data as { ok?: boolean } | null)?.ok) {
    return;
  }

  const { error } = await supabase.from(entity).update({ is_demo: isDemo }).eq('id', targetId);
  if (error) {
    throw new Error(error.message || `Failed to update demo status.`);
  }

  try {
    await supabase.from('admin_audit_logs').insert({
      actor_id: actorId,
      action: `toggle_demo_${entity}`,
      target_type: entity,
      target_id: targetId,
      metadata: { is_demo: isDemo },
    });
  } catch {
    // Non-fatal
  }
}
