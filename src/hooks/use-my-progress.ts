import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { fetchMyProgress } from '@/api/pokehub/trainer.ts'

// Pokédex progress of the signed-in trainer; idle when signed out.
export function useMyProgress () {
  const auth = useAuth()

  return useQuery({
    queryKey: ['pokehub', 'me', 'progress'],
    queryFn: fetchMyProgress,
    enabled: auth.isAuthenticated
  })
}
