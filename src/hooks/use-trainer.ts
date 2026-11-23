import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { fetchMe } from '@/api/pokehub/trainer.ts'

// The signed-in trainer. It appears a few seconds after registration, so a miss isn't retried.
export function useTrainer () {
  const auth = useAuth()

  return useQuery({
    queryKey: ['pokehub', 'me', 'trainer'],
    queryFn: fetchMe,
    enabled: auth.isAuthenticated,
    retry: false
  })
}
