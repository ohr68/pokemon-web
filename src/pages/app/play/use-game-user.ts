import { useEffect, useState } from 'react'
import type { User } from 'oidc-client-ts'
import type { GameConnection } from '@/lib/game-connection.ts'

// The player signed in with the game's own client, or null until they connect it. isChecked
// turns true once the stored sign-in was looked at (and renewed if it had expired).
export function useGameUser (game: GameConnection) {
  const [user, setUser] = useState<User | null>(null)
  const [isChecked, setIsChecked] = useState(false)

  useEffect(() => {
    // Renewed with its refresh token if it expired since the last visit.
    game.getUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsChecked(true))

    // Renewals and the sign-in callback on this page load a new user; a renewal that fails
    // (the PokeHub session ended) removes it, and the panel asks to connect again.
    const onUserLoaded = (u: User) => setUser(u)
    const onUserUnloaded = () => setUser(null)
    game.userManager.events.addUserLoaded(onUserLoaded)
    game.userManager.events.addUserUnloaded(onUserUnloaded)

    return () => {
      game.userManager.events.removeUserLoaded(onUserLoaded)
      game.userManager.events.removeUserUnloaded(onUserUnloaded)
    }
  }, [game])

  return { user, isChecked }
}
