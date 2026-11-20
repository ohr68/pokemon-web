import axios from 'axios'
import { UserManager, WebStorageStateStore } from 'oidc-client-ts'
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
  stateStore: new WebStorageStateStore({ store: window.localStorage, prefix: 'firered.state.' })
})

export function isFireRedCallback () {
  const params = new URLSearchParams(window.location.search)

  return window.location.pathname === '/play' && params.has('code') && params.has('state')
}

// The PokeHub game API as FireRed: same backend, the game's token.
export const fireRedApi = axios.create({ baseURL: env.VITE_POKEHUB_API_URL })

fireRedApi.interceptors.request.use(async (config) => {
  const user = await fireRedUserManager.getUser()

  if (user && !user.expired) {
    config.headers.Authorization = `Bearer ${user.access_token}`
  }

  return config
})
