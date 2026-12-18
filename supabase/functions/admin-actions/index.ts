import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getClients } from '../_shared/security.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const { userClient, adminClient } = getClients(authHeader);

    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const actorId = authData.user.id;

    // Server-side admin/subadmin verification (never trust client state)
    const { data: actorProfile } = await adminClient
      .from('profiles')
      .select('id, role, admin_permissions, is_suspended')
      .eq('id', actorId)
      .maybeSingle();

    if (
      !actorProfile ||
      actorProfile.is_suspended ||
      (actorProfile.role !== 'admin' && actorProfile.role !== 'subadmin')
    ) {
      return jsonResponse({ error: 'Forbidden: Administrator privileges required' }, 403);
    }

    const isFullAdmin = actorProfile.role === 'admin';
    const perms = (actorProfile.admin_permissions as Record<string, boolean> | null) ?? {};
    const hasPerm = (key: string) => isFullAdmin || Boolean(perms[key]);

    const body = await req.json();
    const { action } = body as { action: string };

    if (action === 'delete_content') {
      const { entityType, targetId } = body as {
        entityType: 'project' | 'news' | 'opportunity' | 'mentor' | 'banner';
        targetId: string;
      };

      const configMap: Record<
        string,
        { table: string; perm: string; auditAction: string; selectCols: string }
      > = {
        project: {
          table: 'projects',
          perm: 'can_moderate_projects',
          auditAction: 'delete_project',
          selectCols: 'id, title, slug, thumbnail_url',
        },
        news: {
          table: 'news',
          perm: 'can_manage_news',
          auditAction: 'delete_news',
          selectCols: 'id, title, slug, image_url',
        },
        opportunity: {
          table: 'opportunities',
          perm: 'can_manage_opportunities',
          auditAction: 'delete_opportunity',
          selectCols: 'id, title',
        },
        mentor: {
          table: 'mentor_applications',
          perm: 'can_approve_mentors',
          auditAction: 'delete_mentor',
          selectCols: 'id, full_name, avatar_url',
        },
        banner: {
          table: 'site_banners',
          perm: 'can_manage_banners',
          auditAction: 'delete_banner',
          selectCols: 'id, title, image_url',
        },
      };

      const cfg = configMap[entityType];
      if (!cfg || !targetId) {
        return jsonResponse({ error: 'Invalid delete_content parameters' }, 400);
      }
      if (!hasPerm(cfg.perm)) {
        return jsonResponse({ error: `Forbidden: Missing ${cfg.perm} permission` }, 403);
      }

      const { data: existingRow } = await adminClient
        .from(cfg.table)
        .select(cfg.selectCols)
        .eq('id', targetId)
        .maybeSingle();

      // Clean up internal Supabase Storage files if stored in our buckets
      const candidateUrls: string[] = [];
      if (existingRow) {
        const rowAny = existingRow as Record<string, unknown>;
        for (const key of ['thumbnail_url', 'image_url', 'avatar_url']) {
          const val = rowAny[key];
          if (typeof val === 'string' && val.includes('/storage/v1/object/public/')) {
            candidateUrls.push(val);
          }
        }
      }
      for (const mediaUrl of candidateUrls) {
        try {
          const afterPublic = mediaUrl.split('/storage/v1/object/public/')[1];
          if (afterPublic) {
            const slashIdx = afterPublic.indexOf('/');
            if (slashIdx > 0) {
              const bucket = afterPublic.slice(0, slashIdx);
              const objectPath = decodeURIComponent(afterPublic.slice(slashIdx + 1));
              await adminClient.storage.from(bucket).remove([objectPath]);
            }
          }
        } catch {
          // Ignore storage cleanup errors
        }
      }

      const { error: delError } = await adminClient
        .from(cfg.table)
        .delete()
        .eq('id', targetId);

      if (delError) {
        return jsonResponse({ error: `Failed to delete ${entityType}: ${delError.message}` }, 500);
      }

      const metaRow = (existingRow as Record<string, unknown> | null) ?? {};
      await adminClient.from('admin_audit_logs').insert({
        actor_id: actorId,
        action: cfg.auditAction,
        target_type: entityType,
        target_id: targetId,
        metadata: {
          title: (metaRow.title as string) ?? (metaRow.full_name as string) ?? null,
          slug: (metaRow.slug as string) ?? null,
        },
      });

      return jsonResponse({ ok: true, deletedId: targetId });
    }

    if (action === 'bulk_delete_demo') {
      const { entity } = body as { entity: 'projects' | 'news' };
      if (entity !== 'projects' && entity !== 'news') {
        return jsonResponse({ error: 'Invalid entity for bulk_delete_demo' }, 400);
      }

      const perm = entity === 'projects' ? 'can_moderate_projects' : 'can_manage_news';
      if (!hasPerm(perm)) {
        return jsonResponse({ error: `Forbidden: Missing ${perm} permission` }, 403);
      }

      const selectCols = entity === 'projects' ? 'id, thumbnail_url' : 'id, image_url';
      const { data: demoRows, error: fetchErr } = await adminClient
        .from(entity)
        .select(selectCols)
        .eq('is_demo', true);

      if (fetchErr) {
        return jsonResponse({ error: `Failed to query demo ${entity}: ${fetchErr.message}` }, 500);
      }

      const rows = (demoRows ?? []) as Array<Record<string, unknown>>;
      if (rows.length === 0) {
        return jsonResponse({ ok: true, deletedCount: 0 });
      }

      // Clean up internal Supabase Storage files for demo rows only
      for (const row of rows) {
        const mediaUrl = (row.thumbnail_url ?? row.image_url) as string | undefined;
        if (typeof mediaUrl === 'string' && mediaUrl.includes('/storage/v1/object/public/')) {
          try {
            const afterPublic = mediaUrl.split('/storage/v1/object/public/')[1];
            if (afterPublic) {
              const slashIdx = afterPublic.indexOf('/');
              if (slashIdx > 0) {
                const bucket = afterPublic.slice(0, slashIdx);
                const objectPath = decodeURIComponent(afterPublic.slice(slashIdx + 1));
                await adminClient.storage.from(bucket).remove([objectPath]);
              }
            }
          } catch {
            // Ignore storage cleanup errors
          }
        }
      }

      const { error: delErr } = await adminClient
        .from(entity)
        .delete()
        .eq('is_demo', true);

      if (delErr) {
        return jsonResponse({ error: `Failed to delete demo ${entity}: ${delErr.message}` }, 500);
      }

      await adminClient.from('admin_audit_logs').insert({
        actor_id: actorId,
        action: `bulk_delete_demo_${entity}`,
        target_type: entity,
        target_id: null,
        metadata: { deleted_count: rows.length },
      });

      return jsonResponse({ ok: true, deletedCount: rows.length });
    }

    if (action === 'toggle_demo_flag') {
      const { entity, targetId, isDemo } = body as {
        entity: 'projects' | 'news';
        targetId: string;
        isDemo: boolean;
      };
      if ((entity !== 'projects' && entity !== 'news') || !targetId || typeof isDemo !== 'boolean') {
        return jsonResponse({ error: 'Invalid toggle_demo_flag parameters' }, 400);
      }
      const perm = entity === 'projects' ? 'can_moderate_projects' : 'can_manage_news';
      if (!hasPerm(perm)) {
        return jsonResponse({ error: `Forbidden: Missing ${perm} permission` }, 403);
      }

      const { error: updErr } = await adminClient
        .from(entity)
        .update({ is_demo: isDemo })
        .eq('id', targetId);

      if (updErr) {
        return jsonResponse({ error: `Failed to update demo flag: ${updErr.message}` }, 500);
      }

      await adminClient.from('admin_audit_logs').insert({
        actor_id: actorId,
        action: `toggle_demo_${entity}`,
        target_type: entity,
        target_id: targetId,
        metadata: { is_demo: isDemo },
      });

      return jsonResponse({ ok: true, isDemo });
    }

    if (!isFullAdmin && !(action === 'moderate_project' && hasPerm('can_moderate_projects'))) {
      return jsonResponse({ error: 'Forbidden: Full administrator privileges required' }, 403);
    }

    if (action === 'moderate_project') {
      const { projectId, decision, feedback } = body as {
        projectId: string;
        decision: 'approved' | 'rejected' | 'unpublished';
        feedback: string;
      };

      if (!projectId || !['approved', 'rejected', 'unpublished'].includes(decision)) {
        return jsonResponse({ error: 'Invalid moderation parameters' }, 400);
      }
      if (decision !== 'approved' && (!feedback || feedback.trim().length < 5)) {
        return jsonResponse({ error: 'Feedback is required when rejecting or unpublishing.' }, 400);
      }

      const nextStatus =
        decision === 'approved' ? 'published' : decision === 'rejected' ? 'rejected' : 'archived';

      const updatePayload: Record<string, unknown> = {
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      if (decision === 'approved') {
        updatePayload.published_at = new Date().toISOString();
      }

      const { error: updError } = await adminClient
        .from('projects')
        .update(updatePayload)
        .eq('id', projectId);

      if (updError) {
        return jsonResponse({ error: 'Failed to update project status' }, 500);
      }

      await adminClient.from('project_reviews').insert({
        project_id: projectId,
        reviewer_id: actorId,
        decision,
        feedback: feedback?.trim() || 'Approved by administrator.',
      });

      await adminClient.from('audit_logs').insert({
        actor_id: actorId,
        action: `project.${decision}`,
        target_type: 'project',
        target_id: projectId,
        metadata: { decision },
      });

      return jsonResponse({ ok: true, status: nextStatus });
    }

    if (action === 'manage_user') {
      const { targetUserId, operation, role } = body as {
        targetUserId: string;
        operation: 'suspend' | 'unsuspend' | 'set_role';
        role?: 'user' | 'admin';
      };

      if (!targetUserId || targetUserId === actorId) {
        return jsonResponse({ error: 'Cannot modify your own admin status or suspension.' }, 400);
      }

      if (operation === 'suspend' || operation === 'unsuspend') {
        const isSuspended = operation === 'suspend';
        const { error } = await adminClient
          .from('profiles')
          .update({ is_suspended: isSuspended })
          .eq('id', targetUserId);
        if (error) return jsonResponse({ error: 'Failed to update user' }, 500);

        await adminClient.from('audit_logs').insert({
          actor_id: actorId,
          action: `user.${operation}`,
          target_type: 'profile',
          target_id: targetUserId,
        });
        return jsonResponse({ ok: true });
      }

      if (operation === 'set_role' && role && ['user', 'admin'].includes(role)) {
        const { error } = await adminClient
          .from('profiles')
          .update({ role })
          .eq('id', targetUserId);
        if (error) return jsonResponse({ error: 'Failed to update role' }, 500);

        await adminClient.from('audit_logs').insert({
          actor_id: actorId,
          action: 'user.role_change',
          target_type: 'profile',
          target_id: targetUserId,
          metadata: { role },
        });
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: 'Invalid user management operation' }, 400);
    }

    if (action === 'resolve_report') {
      const { reportId, status, resolutionNotes } = body as {
        reportId: string;
        status: 'resolved' | 'dismissed';
        resolutionNotes?: string;
      };

      if (!reportId || !['resolved', 'dismissed'].includes(status)) {
        return jsonResponse({ error: 'Invalid report parameters' }, 400);
      }

      const { error } = await adminClient
        .from('reports')
        .update({
          status,
          resolved_by: actorId,
          resolution_notes: resolutionNotes?.trim() || null,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', reportId);

      if (error) return jsonResponse({ error: 'Failed to resolve report' }, 500);

      await adminClient.from('audit_logs').insert({
        actor_id: actorId,
        action: `report.${status}`,
        target_type: 'report',
        target_id: reportId,
      });

      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown admin action' }, 400);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
