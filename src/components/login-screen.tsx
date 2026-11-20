import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Seo } from '@/components/seo.tsx'
import { signIn } from '@/lib/auth.ts'
import PokeballImage from '@/assets/pokeball.png'
import StartersImage from '@/assets/starters.webp'

export interface LoginScreenProps {
  // Where to come back to after signing in.
  returnTo?: string
  email?: string
}

// The app's sign-in page, shown in place of every page while signed out. Passwords are
// entered on PokeHub's own sign-in page (Keycloak), never in this app.
export function LoginScreen ({ returnTo, email }: LoginScreenProps) {
  const [isRedirecting, setIsRedirecting] = useState(false)

  async function handleSignIn () {
    setIsRedirecting(true)

    try {
      await signIn({ returnTo, email })
    } catch {
      setIsRedirecting(false)
      toast.error('O serviço de login está indisponível. Tente de novo em instantes.')
    }
  }

  return (
    <div className='relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-16 antialiased'>
      <Seo title='Entrar' description='Entre para acessar sua Pokédex' name='pokemon.app' type='user' />

      {/* The starters as a faint, repeating pattern: inverted on light backgrounds so the
          image's black background turns white. */}
      <div
        aria-hidden
        className='absolute inset-0 -z-10 opacity-[0.07] grayscale invert dark:opacity-[0.09] dark:invert-0'
        style={{ backgroundImage: `url(${StartersImage})`, backgroundSize: '42rem auto', backgroundRepeat: 'repeat' }}
      />

      <div className='relative w-full max-w-3xl rounded-3xl border bg-background/95 px-6 pb-14 pt-20 text-center shadow-2xl backdrop-blur-sm sm:px-12 sm:pt-24'>
        <img
          src={PokeballImage}
          alt=''
          className='absolute -left-3 -top-14 size-28 rounded-full drop-shadow-xl sm:-left-10 sm:-top-16 sm:size-36'
        />

        <div className='mx-auto flex max-w-md flex-col items-center gap-4'>
          <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>Bem-vindo, treinador!</h1>
          <p className='text-balance text-muted-foreground sm:text-lg'>
            Entre com sua conta PokeHub para escolher seu Pokémon inicial, acompanhar sua Pokédex,
            trocar Pokémon e jogar.
          </p>
          <Button size='lg' className='mt-2 px-10 text-base' onClick={handleSignIn} disabled={isRedirecting}>
            Entrar
          </Button>
          <p className='text-sm text-muted-foreground'>
            Ainda não tem conta?{' '}
            <Link to='/auth/sign-up' className='font-medium text-foreground underline underline-offset-4'>
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
