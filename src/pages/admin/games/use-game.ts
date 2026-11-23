import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchManagedGame } from '@/api/pokehub/games.ts'
import { getProblem } from '@/lib/pokehub-api.ts'

export function useGame () {
  const { gameId = '' } = useParams<{ gameId: string }>()
  const queryClient = useQueryClient()
  const game = useQuery({ queryKey: ['pokehub', 'admin', 'games', gameId], queryFn: () => fetchManagedGame(gameId) })

  // Everything showing games may have changed: the admin list, the games list, the play page.
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pokehub'] })

  return { game, refresh }
}

export function failed (error: unknown, fallback: string) {
  toast.error(getProblem(error)?.detail ?? fallback)
}
