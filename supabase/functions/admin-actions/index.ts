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

    // Server-side admin verification (never trust client state)
    const { data: actorProfile } = await adminClient
      .from('profiles')
      .select('id, role, is_suspended')
      .eq('id', actorId)
      .maybeSingle();

    if (!actorProfile || actorProfile.role !== 'admin' || actorProfile.is_suspended) {
      return jsonResponse({ error: 'Forbidden: Administrator privileges required' }, 403);
    }

    const body = await req.json();
    const { action } = body as { action: string };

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
