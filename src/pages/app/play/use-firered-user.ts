import { useEffect, useState } from 'react'
import type { User } from 'oidc-client-ts'
import { fireRedUserManager, getFireRedUser } from '@/lib/firered-auth.ts'

// The player signed in with FireRed's own client, or null until they connect it.
export function useFireRedUser () {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    // Renewed with its refresh token if it expired since the last visit.
    getFireRedUser().then(setUser).catch(() => setUser(null))

    // Renewals and the sign-in callback on this page load a new user; a renewal that fails
    // (the PokeHub session ended) removes it, and the panel asks to connect again.
    const onUserLoaded = (u: User) => setUser(u)
    const onUserUnloaded = () => setUser(null)
    fireRedUserManager.events.addUserLoaded(onUserLoaded)
    fireRedUserManager.events.addUserUnloaded(onUserUnloaded)

    return () => {
      fireRedUserManager.events.removeUserLoaded(onUserLoaded)
      fireRedUserManager.events.removeUserUnloaded(onUserUnloaded)
    }
  }, [])

  return user
}
