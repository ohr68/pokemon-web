import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { toast } from 'sonner'
import { fetchMyTrophies } from '@/api/pokehub/progression.ts'
import { findNewTrophies, markTrophiesSeen, readSeenTrophies } from '@/lib/seen-trophies.ts'
import { TrophyToast } from './trophy-toast.tsx'

const MAX_TOASTS = 3
const TOAST_MS = 7_000

// Announces each trophy once per browser, including ones earned while the app was closed.
export function TrophyNotifications () {
  const auth = useAuth()
  const userId = auth.user?.profile.sub
  const { data } = useQuery({
    queryKey: ['pokehub', 'me', 'trophies'],
    queryFn: fetchMyTrophies,
    enabled: auth.isAuthenticated,
    refetchInterval: 15_000
  })

  useEffect(() => {
    if (!data || !userId) return

    const trophies = data
    const user = userId

    // Waits for the tab the player is looking at: another open tab must not use up the
    // announcement where nobody sees it.
    function announce () {
      if (document.visibilityState !== 'visible' || !document.hasFocus()) return

      const fresh = findNewTrophies(trophies, readSeenTrophies(user))
      // Recorded first, so a repeated effect can't announce the same trophy twice.
      markTrophiesSeen(user, trophies)

      fresh.slice(0, MAX_TOASTS).forEach((trophy) => {
        toast.custom((id) => <TrophyToast trophy={trophy} onClose={() => toast.dismiss(id)} />, { duration: TOAST_MS })
      })

      if (fresh.length > MAX_TOASTS) toast.success(`E mais ${fresh.length - MAX_TOASTS} troféus desbloqueados!`)
    }

    announce()
    window.addEventListener('focus', announce)
    document.addEventListener('visibilitychange', announce)

    return () => {
      window.removeEventListener('focus', announce)
      document.removeEventListener('visibilitychange', announce)
    }
  }, [data, userId])

  return null
}
