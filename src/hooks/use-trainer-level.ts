import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { fetchMyLevel } from '@/api/pokehub/progression.ts'

// The signed-in trainer's level and XP. XP is awarded in the background a few seconds after
// what earned it, so it's refreshed every half minute while a page shows it.
export function useTrainerLevel () {
  const auth = useAuth()

  return useQuery({
    queryKey: ['pokehub', 'me', 'level'],
    queryFn: fetchMyLevel,
    enabled: auth.isAuthenticated,
    refetchInterval: 30_000
  })
}
