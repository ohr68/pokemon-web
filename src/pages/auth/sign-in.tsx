import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Seo } from '@/components/seo.tsx'
import { signIn } from '@/lib/auth.ts'

export function SignIn () {
  const [searchParams] = useSearchParams()
  const [isRedirecting, setIsRedirecting] = useState(false)

  // Passwords are entered on PokeHub's own sign-in page (Keycloak), never in this app.
  async function handleSignIn () {
    setIsRedirecting(true)

    try {
      await signIn({
        returnTo: searchParams.get('returnTo') ?? '/',
        email: searchParams.get('email') ?? undefined
      })
    } catch {
      setIsRedirecting(false)
      toast.error('The sign-in service is unavailable. Try again in a moment.')
    }
  }

  return (
    <div>
      <Seo
        title='Login'
        description='SignIn to see all the app resources'
        name='pokemon.app'
        type='manager'
      />
      <div className='p-8'>
        <Button variant='ghost' asChild className='absolute right-8 top-8'>
          <Link to='/auth/sign-up'>
            New user
          </Link>
        </Button>
        <div className='flex w-[350px] flex-col justify-center gap-6'>
          <div className='flex flex-col gap-2 text-center'>
            <h1 className='text-2xl font-semibold tracking-tight'>Access panel</h1>
            <p className='text-sm text-muted-foreground'>
              Check on your Pokedex!
            </p>
          </div>
          <Button className='w-full' onClick={handleSignIn} disabled={isRedirecting}>
            Sign in with PokeHub
          </Button>
        </div>
      </div>
    </div>
  )
}
