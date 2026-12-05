import { supabase, isSupabaseConfigured } from '@/integrations/supabase'

/**
 * Records a real-world user activity event into PostgreSQL `activity_logs`.
 * Non-blocking: never interrupts login/signup/app flows if offline or unmigrated.
 *
 * @param {object} params
 * @param {string|null} [params.workspaceId]
 * @param {string} params.action
 * @param {string} [params.entityType]
 * @param {string|null} [params.entityId]
 * @param {string} [params.entityTitle]
 * @param {Record<string, unknown>} [params.details]
 */
export async function logUserActivity({
  workspaceId = null,
  action = 'login',
  entityType = 'session',
  entityId = null,
  entityTitle = '',
  details = {},
} = {}) {
  if (!isSupabaseConfigured || !supabase?.rpc) return null

  try {
    const { data, error } = await supabase.rpc('record_user_activity', {
      p_workspace_id: workspaceId,
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId,
      p_entity_title: entityTitle,
      p_details: details,
    })

    if (error) {
      // Fallback: direct insert into activity_logs if workspaceId is known and RPC is not yet deployed
      if (workspaceId) {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user?.id) {
          await supabase.from('activity_logs').insert({
            workspace_id: workspaceId,
            user_id: user.id,
            action,
            entity_type: entityType,
            entity_id: entityId || user.id,
            entity_title: entityTitle || '',
            details: details || {},
          })
        }
      }
      return null
    }

    return data
  } catch {
    return null
  }
}
