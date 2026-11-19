import { z } from 'zod'

const envSchema = z.object({
  MODE: z.enum(['production', 'development', 'test']),
  VITE_API_URL: z.url(),
  VITE_ENABLE_API_DELAY: z.string().transform((value) => value === 'true'),
  VITE_POKEHUB_API_URL: z.url(),
  VITE_KEYCLOAK_AUTHORITY: z.url(),
  VITE_KEYCLOAK_CLIENT_ID: z.string().min(1)
})

export const env = envSchema.parse(import.meta.env)
