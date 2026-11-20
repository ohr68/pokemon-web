import { useSearchParams } from 'react-router-dom'
import { LoginScreen } from '@/components/login-screen.tsx'

export function SignIn () {
  const [searchParams] = useSearchParams()

  return (
    <LoginScreen
      returnTo={searchParams.get('returnTo') ?? '/'}
      email={searchParams.get('email') ?? undefined}
    />
  )
}
