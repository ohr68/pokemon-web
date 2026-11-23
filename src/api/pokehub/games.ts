import { env } from '@/env.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'

// Games registered on PokeHub: the list and play pages for trainers, and the admin pages.

export interface Game {
  id: string
  name: string
  slug: string
  description: string | null
  url: string
  clientId: string
  // Relative to the API root; turn them into full URLs with apiUrl.
  iconUrl: string | null
  coverUrl: string | null
  hasRom: boolean
}

export interface GameRom {
  id: string
  fileName: string
  sizeBytes: number
  sha256: string
}

export interface GameDetails extends Omit<Game, 'hasRom'> {
  screenshotUrls: string[]
  rom: GameRom | null
}

export type GameFileKind = 'Cover' | 'Icon' | 'Screenshot' | 'Rom'

export interface ManagedGameFile {
  id: string
  kind: GameFileKind
  fileName: string
  contentType: string
  sizeBytes: number
  sha256: string
  uploadedOnUtc: string
  url: string | null
}

export interface ManagedGame {
  id: string
  name: string
  slug: string
  description: string | null
  url: string
  clientId: string
  isActive: boolean
  rateLimitPerMinute: number
  // The last National Dex number in the game; null when it takes any Pokémon.
  maxSpeciesId: number | null
  webhookUrl: string | null
  webhookSecret: string | null
  files: ManagedGameFile[]
}

export interface WebhookDelivery {
  id: string
  eventType: string
  createdOnUtc: string
  status: 'delivered' | 'pending' | 'retrying' | 'failed'
  attempts: number
  lastStatusCode: number | null
  lastError: string | null
  nextAttemptOnUtc: string | null
  deliveredOnUtc: string | null
}

export interface RegisterGameInput {
  name: string
  slug: string
  description: string | null
  url: string
  redirectUris: string[]
  webOrigins: string[]
}

/** A full URL for a path the API returned relative to its root (images). */
export function apiUrl (path: string): string {
  return new URL(path, env.VITE_POKEHUB_API_URL).toString()
}

export async function fetchGames (): Promise<Game[]> {
  return (await pokehubApi.get<Game[]>('games')).data
}

export async function fetchGame (slug: string): Promise<GameDetails> {
  return (await pokehubApi.get<GameDetails>(`games/${slug}`)).data
}

export async function downloadRom (slug: string, onProgress: (share: number) => void): Promise<ArrayBuffer> {
  const response = await pokehubApi.get<ArrayBuffer>(`games/${slug}/rom`, {
    responseType: 'arraybuffer',
    onDownloadProgress: (event) => onProgress(event.total ? event.loaded / event.total : 0)
  })

  return response.data
}

export async function fetchMyPermissions (): Promise<string[]> {
  return (await pokehubApi.get<string[]>('users/permissions')).data
}

// Admin

export async function fetchManagedGames (): Promise<ManagedGame[]> {
  return (await pokehubApi.get<ManagedGame[]>('games/manage')).data
}

export async function fetchManagedGame (gameId: string): Promise<ManagedGame> {
  return (await pokehubApi.get<ManagedGame>(`games/manage/${gameId}`)).data
}

export async function registerGame (input: RegisterGameInput): Promise<{ id: string, clientId: string }> {
  return (await pokehubApi.post<{ id: string, clientId: string }>('games', input)).data
}

export async function updateGame (gameId: string, input: { name: string, description: string | null, rateLimitPerMinute: number, maxSpeciesId: number | null }) {
  await pokehubApi.put(`games/${gameId}`, input)
}

export async function turnGame (gameId: string, on: boolean) {
  await pokehubApi.post(`games/${gameId}/${on ? 'turn-on' : 'turn-off'}`)
}

export async function uploadGameFile (
  gameId: string,
  kind: 'cover' | 'icon' | 'rom' | 'screenshots',
  file: File,
  onProgress?: (share: number) => void
): Promise<string> {
  const form = new FormData()
  form.append('file', file)

  const response = await pokehubApi.post<string>(`games/${gameId}/files/${kind}`, form, {
    onUploadProgress: (event) => onProgress?.(event.total ? event.loaded / event.total : 0)
  })

  return response.data
}

export async function deleteGameFile (gameId: string, fileId: string) {
  await pokehubApi.delete(`games/${gameId}/files/${fileId}`)
}

export async function setWebhook (gameId: string, url: string | null) {
  await pokehubApi.put(`games/${gameId}/webhook`, { url })
}

export async function rotateWebhookSecret (gameId: string) {
  await pokehubApi.post(`games/${gameId}/webhook/rotate-secret`)
}

export async function sendTestWebhook (gameId: string) {
  await pokehubApi.post(`games/${gameId}/webhook/test`)
}

export async function fetchWebhookDeliveries (gameId: string): Promise<WebhookDelivery[]> {
  return (await pokehubApi.get<WebhookDelivery[]>(`games/${gameId}/webhook/deliveries`)).data
}
