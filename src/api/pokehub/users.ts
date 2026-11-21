import { pokehubApi } from '@/lib/pokehub-api.ts'

export interface ManagedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  isAdministrator: boolean
}

export async function fetchManagedUsers (): Promise<ManagedUser[]> {
  return (await pokehubApi.get<ManagedUser[]>('users/manage')).data
}

export async function setAdministrator (userId: string, isAdministrator: boolean) {
  if (isAdministrator) {
    await pokehubApi.put(`users/${userId}/administrator`)
  } else {
    await pokehubApi.delete(`users/${userId}/administrator`)
  }
}
