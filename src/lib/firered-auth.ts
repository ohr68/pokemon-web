import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts'
import { env } from '@/env.ts'

// FireRed is a game on the PokeHub platform, so it signs players in with its own client
// (game-firered). The game API only accepts tokens issued to a registered game, which is
// how PokeHub knows the Pokémon came from FireRed. Stored apart from pokemon-web's session.
export const fireRedClientId = 'game-firered'

export const fireRedUserManager = new UserManager({
  authority: env.VITE_KEYCLOAK_AUTHORITY,
  client_id: fireRedClientId,
  redirect_uri: `${window.location.origin}/play`,
  scope: 'openid profile email',
  userStore: new WebStorageStateStore({ store: window.localStorage, prefix: 'firered.' }),
  stateStore: new WebStorageStateStore({ store: window.localStorage, prefix: 'firered.state.' }),
  // Renews the token with the refresh token shortly before it expires, while a page is open.
  automaticSilentRenew: true
})

let renewing: Promise<User | null> | null = null

/**
 * The FireRed sign-in, renewed with its refresh token when the access token expired (a tab
 * left in the background, a visit after a break). Null when the PokeHub session itself
 * ended: the player connects again.
 */
export async function getFireRedUser (): Promise<User | null> {
  const user = await fireRedUserManager.getUser()

  if (user && !user.expired) return user
  if (!user?.refresh_token) return null

  // One renewal at a time: concurrent requests wait for the same one.
  renewing ??= fireRedUserManager.signinSilent()
    .catch(async () => {
      await fireRedUserManager.removeUser()
      return null
    })
    .finally(() => { renewing = null })

  return renewing
}

let completing: Promise<User> | null = null

/**
 * Finishes the sign-in when Keycloak sends the player back. Runs once per return, however
 * many times it is called (React runs effects twice in development): exchanging the same
 * code twice makes Keycloak treat it as a replay and drop FireRed from the session, after
 * which the token can't be renewed.
 */
export function completeFireRedSignIn (): Promise<User> {
  completing ??= fireRedUserManager.signinRedirectCallback()
  return completing
}

export function isFireRedCallback () {
  const params = new URLSearchParams(window.location.search)

  return window.location.pathname === '/play' && params.has('code') && params.has('state')
}

// The PokeHub game API as FireRed: same backend, the game's token.
export const fireRedApi = axios.create({ baseURL: env.VITE_POKEHUB_API_URL })

fireRedApi.interceptors.request.use(async (config) => {
  const user = await getFireRedUser()

  if (user) {
    config.headers.Authorization = `Bearer ${user.access_token}`
  }

  return config
})

// A token refused anyway (revoked, or expired between the check and the request) is renewed
// once and the request sent again.
fireRedApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined

    if (error.response?.status !== 401 || !config || config.retried) throw error

    const user = await fireRedUserManager.getUser()
    if (!user?.refresh_token) throw error

    const renewed = await fireRedUserManager.signinSilent().catch(() => null)
    if (!renewed) throw error

    config.retried = true
    config.headers.Authorization = `Bearer ${renewed.access_token}`
    return fireRedApi.request(config)
  }
)
