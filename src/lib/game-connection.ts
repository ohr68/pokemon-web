import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { ErrorResponse, UserManager, WebStorageStateStore, type User } from 'oidc-client-ts'
import { env } from '@/env.ts'
import { shortGameName } from '@/lib/game-names.ts'

// Each game on the PokeHub platform signs players in with its own client (game-firered, say).
// The game API only accepts tokens issued to a registered game, which is how PokeHub knows
// which game the Pokémon came from. Each game's sign-in is stored apart from pokemon-web's
// session and from the other games'.

export interface ConnectedGame {
  id: string
  slug: string
  clientId: string
  name: string
}

export interface GameConnection extends ConnectedGame {
  userManager: UserManager
  // The PokeHub game API as this game: same backend, the game's token.
  api: AxiosInstance
  getUser: () => Promise<User | null>
  completeSignIn: () => Promise<User>
  // Connects without asking the player anything, when this tab hasn't tried yet. Keycloak
  // already knows them from pokemon-web's sign-in, so it sends them straight back.
  canAutoConnect: () => boolean
  autoConnect: () => Promise<void>
  // A key in this browser's storage that no other game shares.
  storageKey: (name: string) => string
}

const connections = new Map<string, GameConnection>()

/** The game's connection, created once per page load and shared by everything on it. */
export function connectGame (game: ConnectedGame): GameConnection {
  const existing = connections.get(game.slug)
  if (existing) return existing

  const connection = createConnection(game)
  connections.set(game.slug, connection)
  return connection
}

function createConnection ({ id, slug, clientId, name }: ConnectedGame): GameConnection {
  // FireRed's sign-in, settings and transfer notes were stored under "firered." before there
  // were other games, so the prefix stays the slug and they carry over.
  const prefix = `${slug}.`

  const userManager = new UserManager({
    authority: env.VITE_KEYCLOAK_AUTHORITY,
    client_id: clientId,
    redirect_uri: `${window.location.origin}/play`,
    scope: 'openid profile email',
    userStore: new WebStorageStateStore({ store: window.localStorage, prefix }),
    stateStore: new WebStorageStateStore({ store: window.localStorage, prefix: `${prefix}state.` }),
    // Renews the token with the refresh token shortly before it expires, while a page is open.
    automaticSilentRenew: true
  })

  let renewing: Promise<User | null> | null = null

  // The game's sign-in, renewed with its refresh token when the access token expired (a tab
  // left in the background, a visit after a break). Null when the PokeHub session itself
  // ended: the player connects again.
  async function getUser (): Promise<User | null> {
    const user = await userManager.getUser()

    if (user && !user.expired) return user
    if (!user?.refresh_token) return null

    // One renewal at a time: concurrent requests wait for the same one.
    renewing ??= userManager.signinSilent()
      .catch(async () => {
        await userManager.removeUser()
        return null
      })
      .finally(() => { renewing = null })

    return renewing
  }

  let completing: Promise<User> | null = null

  // Finishes the sign-in when Keycloak sends the player back. Runs once per return, however
  // many times it is called (React runs effects twice in development): exchanging the same
  // code twice makes Keycloak treat it as a replay and drop the game from the session, after
  // which the token can't be renewed.
  function completeSignIn (): Promise<User> {
    completing ??= userManager.signinRedirectCallback().then((user) => {
      // Connected: if this sign-in ends later, opening the page connects again by itself.
      forgetAutoConnect()
      return user
    })
    return completing
  }

  // Tried once per tab, so a refusal shows the connect button instead of sending the player
  // back and forth.
  const autoConnectKey = `${prefix}autoConnectTried`

  function canAutoConnect () {
    try {
      return sessionStorage.getItem(autoConnectKey) === null
    } catch {
      return false
    }
  }

  function forgetAutoConnect () {
    try {
      sessionStorage.removeItem(autoConnectKey)
    } catch {
      // Nothing stored.
    }
  }

  async function autoConnect () {
    try {
      sessionStorage.setItem(autoConnectKey, 'tried')
    } catch {
      // Without storage it can't remember trying, so it doesn't try at all.
      return
    }

    // prompt=none: Keycloak answers right away, signed in or with an error, and never shows
    // its sign-in page.
    await userManager.signinRedirect({ prompt: 'none', state: { auto: true } })
  }

  const api = axios.create({ baseURL: env.VITE_POKEHUB_API_URL })

  api.interceptors.request.use(async (config) => {
    const user = await getUser()

    if (user) {
      config.headers.Authorization = `Bearer ${user.access_token}`
    }

    return config
  })

  // A token refused anyway (revoked, or expired between the check and the request) is renewed
  // once and the request sent again.
  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const config = error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined

      if (error.response?.status !== 401 || !config || config.retried) throw error

      const user = await userManager.getUser()
      if (!user?.refresh_token) throw error

      const renewed = await userManager.signinSilent().catch(() => null)
      if (!renewed) throw error

      config.retried = true
      config.headers.Authorization = `Bearer ${renewed.access_token}`
      return api.request(config)
    }
  )

  return {
    id,
    slug,
    clientId,
    // How the save panel's messages name the game.
    name: shortGameName(name),
    userManager,
    api,
    getUser,
    completeSignIn,
    canAutoConnect,
    autoConnect,
    storageKey: (key) => `${prefix}${key}`
  }
}

// Every game's sign-in returns to /play.
export function isGameSignInCallback () {
  const params = new URLSearchParams(window.location.search)

  return window.location.pathname === '/play' && params.has('code') && params.has('state')
}

/**
 * The game this sign-in return belongs to: the one that stored its state before sending the
 * player to Keycloak. Null when none of them did (an old or reused link).
 */
export async function findSignInGame (games: ConnectedGame[]): Promise<GameConnection | null> {
  const state = new URLSearchParams(window.location.search).get('state')
  if (!state) return null

  for (const game of games) {
    const connection = connectGame(game)
    if (await connection.userManager.settings.stateStore.get(state)) return connection
  }

  return null
}

/** Whether a sign-in started by itself (auto-connect), as Keycloak's answer carries it back. */
export function isAutoSignIn (result: User | unknown): boolean {
  const state = result instanceof ErrorResponse ? result.state : (result as User | undefined)?.state
  return (state as { auto?: boolean } | undefined)?.auto === true
}

// Keycloak's answers to a silent sign-in when the player would have to do something first.
const NEEDS_THE_PLAYER = new Set(['login_required', 'interaction_required', 'consent_required'])

/** A silent sign-in Keycloak turned down because the player must sign in or agree first. */
export function needsThePlayer (error: unknown): boolean {
  return error instanceof ErrorResponse && error.error !== null && NEEDS_THE_PLAYER.has(error.error)
}
