import { UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { env } from '@/env.ts'

export interface SignInState {
  returnTo?: string
}

// Created once and shared: AuthProvider drives it from React, and the PokeHub
// axios client reads the current access token from it.
export const userManager = new UserManager({
  authority: env.VITE_KEYCLOAK_AUTHORITY,
  client_id: env.VITE_KEYCLOAK_CLIENT_ID,
  redirect_uri: `${window.location.origin}/auth/callback`,
  post_logout_redirect_uri: window.location.origin,
  scope: 'openid profile email',
  // Keeps the session across reloads and tabs; the refresh token renews it silently.
  userStore: new WebStorageStateStore({ store: window.localStorage }),
  automaticSilentRenew: true
})

export function signIn (options?: { returnTo?: string, email?: string }) {
  return userManager.signinRedirect({
    state: { returnTo: options?.returnTo ?? window.location.pathname } satisfies SignInState,
    login_hint: options?.email
  })
}
