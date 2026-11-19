import { useAuth } from 'react-oidc-context'
import { Link } from 'react-router-dom'
import { Spinner } from '@/components/ui/spinner.tsx'

// AuthProvider exchanges the code in the URL and then navigates away (see app.tsx).
export function AuthCallback () {
  const auth = useAuth()

  if (auth.error) {
    return (
      <div className='flex flex-col items-center gap-3 text-center'>
        <h1 className='text-xl font-semibold'>Sign-in failed</h1>
        <p className='text-sm text-muted-foreground'>{auth.error.message}</p>
        <Link to='/auth/sign-in' className='text-sm underline underline-offset-4'>Try again</Link>
      </div>
    )
  }

  return (
    <div className='flex items-center gap-3'>
      <Spinner className='size-5' />
      <span className='font-medium'>Signing you in...</span>
    </div>
  )
}
