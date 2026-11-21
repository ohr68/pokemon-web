import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { fetchMyWallet } from '@/api/pokehub/economy.ts'

// The signed-in trainer's coins. Earnings arrive a few seconds after what earned them, so
// it's refreshed every half minute while shown.
export function useWallet () {
  const auth = useAuth()

  return useQuery({
    queryKey: ['pokehub', 'me', 'wallet'],
    queryFn: fetchMyWallet,
    enabled: auth.isAuthenticated,
    refetchInterval: 30_000
  })
}
