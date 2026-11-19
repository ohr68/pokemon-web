import { pokehubApi } from '@/lib/pokehub-api.ts'

export interface RegisterUserBody {
  email: string
  password: string
  firstName: string
  lastName: string
}

export async function registerUser (body: RegisterUserBody): Promise<string> {
  const response = await pokehubApi.post<string>('users/register', body)

  return response.data
}
