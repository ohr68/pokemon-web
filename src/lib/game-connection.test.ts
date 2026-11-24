import { ErrorResponse, type User } from 'oidc-client-ts'
import { describe, expect, it } from 'vitest'
import { isAutoSignIn, needsThePlayer } from './game-connection.ts'

const refused = (error: string, auto: boolean) =>
  new ErrorResponse({ error, userState: auto ? { auto: true } : undefined })

describe('a sign-in that started by itself', () => {
  it('is told apart by the state it carried to Keycloak and back', () => {
    expect(isAutoSignIn({ state: { auto: true } } as unknown as User)).toBe(true)
    expect(isAutoSignIn({ state: undefined } as unknown as User)).toBe(false)
    expect(isAutoSignIn(refused('login_required', true))).toBe(true)
    expect(isAutoSignIn(refused('login_required', false))).toBe(false)
  })

  it('stays quiet only when Keycloak needs the player to sign in or agree', () => {
    expect(needsThePlayer(refused('login_required', true))).toBe(true)
    expect(needsThePlayer(refused('consent_required', true))).toBe(true)
    expect(needsThePlayer(refused('unauthorized_client', true))).toBe(false)
    expect(needsThePlayer(new Error('network'))).toBe(false)
  })
})
