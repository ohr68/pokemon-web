import { pokehubApi } from '@/lib/pokehub-api.ts'

export interface SystemStatus {
  services: Array<{ name: string, status: 'Healthy' | 'Degraded' | 'Unhealthy' }>
  // Per module: failed in the window, and waiting for too long.
  modules: Array<{ module: string, failed: number, stuck: number }>
  recentFailures: Array<{ module: string, kind: 'outbox' | 'inbox', event: string, error: string, occurredOnUtc: string }>
  webhooksRetrying: number
  webhooksGivenUp: Array<{ game: string, eventType: string, attempts: number, statusCode: number | null, error: string | null, createdOnUtc: string }>
  backups: { databaseUtc: string | null, identityUtc: string | null }
  windowDays: number
}

export async function fetchSystemStatus (): Promise<SystemStatus> {
  return (await pokehubApi.get<SystemStatus>('system/status')).data
}
