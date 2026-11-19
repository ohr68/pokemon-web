import axios from 'axios'
import { env } from '@/env.ts'
import { signIn, userManager } from '@/lib/auth.ts'

// Talks to the PokeHub backend. The PokéAPI client in lib/axios.ts stays for
// data PokeHub doesn't hold (details, flavor text, evolution chains).
export const pokehubApi = axios.create({
  baseURL: env.VITE_POKEHUB_API_URL
})

pokehubApi.interceptors.request.use(async (config) => {
  const user = await userManager.getUser()

  if (user && !user.expired) {
    config.headers.Authorization = `Bearer ${user.access_token}`
  }

  return config
})

pokehubApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    // A token was sent and rejected, so the session ended (expired or revoked): sign in
    // again and come back here. Requests sent without a token (signed out, or signing
    // out right now) just fail; starting a sign-in for them would race with sign-out.
    const sentToken = axios.isAxiosError(error) && Boolean(error.config?.headers?.Authorization)

    if (sentToken && error.response?.status === 401) {
      await userManager.removeUser()
      await signIn()
    }

    throw error
  }
)

export interface ProblemDetails {
  title?: string
  detail?: string
  status?: number
}

export function getProblem (error: unknown): ProblemDetails | undefined {
  return axios.isAxiosError<ProblemDetails>(error) ? error.response?.data : undefined
}
