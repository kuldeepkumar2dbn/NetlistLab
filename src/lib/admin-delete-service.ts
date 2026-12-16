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
