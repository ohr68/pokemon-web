import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { fetchMyPermissions } from '@/api/pokehub/games.ts'

export const GAMES_MANAGE = 'games:manage'

// What the signed-in user may do, to show or hide pages. The API still checks every request.
export function usePermissions () {
  const auth = useAuth()

  const { data } = useQuery({
    queryKey: ['pokehub', 'me', 'permissions'],
    queryFn: fetchMyPermissions,
    enabled: auth.isAuthenticated,
    staleTime: 5 * 60_000
  })

  const permissions = data ?? []

  return { permissions, isAdmin: permissions.includes(GAMES_MANAGE), isLoaded: data !== undefined }
}
