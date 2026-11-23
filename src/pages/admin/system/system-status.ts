// The daily backup is late after this long.
const DATABASE_BACKUP_MAX_HOURS = 48

export const SERVICE_NAMES: Record<string, string> = {
  npgsql: 'Banco de dados',
  redis: 'Redis',
  KeyCloak: 'Keycloak',
  'masstransit-bus': 'Mensageria'
}

export type Level = 'ok' | 'warning' | 'error'

export function moduleName (schema: string) {
  return schema.charAt(0).toUpperCase() + schema.slice(1)
}

export function backupLevel (utc: string | null): Level {
  if (!utc) return 'warning'
  return Date.now() - new Date(utc).getTime() > DATABASE_BACKUP_MAX_HOURS * 3_600_000 ? 'warning' : 'ok'
}

export function age (utc: string | null) {
  if (!utc) return 'Nenhum registrado'

  const minutes = Math.floor((Date.now() - new Date(utc).getTime()) / 60_000)
  if (minutes < 1) return 'Agora há pouco'
  if (minutes < 60) return `Há ${minutes} min`
  if (minutes < 48 * 60) return `Há ${Math.floor(minutes / 60)} h`
  return `Há ${Math.floor(minutes / 1440)} dias`
}
