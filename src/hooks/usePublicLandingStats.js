import { useQuery } from '@tanstack/react-query'
import { supabase, isSupabaseConfigured } from '@/integrations/supabase'

/**
 * Fetches live aggregate platform counts from Supabase via `get_public_landing_stats` RPC.
 * Returns zero PII — only aggregate counts and measured round-trip latency.
 */
export function usePublicLandingStats() {
  return useQuery({
    queryKey: ['public', 'landing-stats'],
    queryFn: async () => {
      if (!isSupabaseConfigured) {
        return {
          totalUsers: 0,
          totalWorkspaces: 0,
          totalProjects: 0,
          totalTasks: 0,
          completedTasks: 0,
          totalDocuments: 0,
          latencyMs: null,
          updatedAt: null,
        }
      }

      const start = performance.now()
      const { data, error } = await supabase.rpc('get_public_landing_stats')
      const latencyMs = Math.max(1, Math.round(performance.now() - start))

      if (error) {
        throw error
      }

      return {
        totalUsers: Number(data?.totalUsers ?? 0),
        totalWorkspaces: Number(data?.totalWorkspaces ?? 0),
        totalProjects: Number(data?.totalProjects ?? 0),
        totalTasks: Number(data?.totalTasks ?? 0),
        completedTasks: Number(data?.completedTasks ?? 0),
        totalDocuments: Number(data?.totalDocuments ?? 0),
        latencyMs,
        updatedAt: data?.updatedAt || new Date().toISOString(),
      }
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 1,
  })
}
