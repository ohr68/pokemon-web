import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import z from 'zod'
import { Seo } from '@/components/seo'
import { useMutation } from '@tanstack/react-query'
import { registerUser } from '@/api/pokehub/register-user.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { signIn } from '@/lib/auth.ts'

// Mirrors the backend's rules so most mistakes are caught before sending.
const signUpForm = z.object({
  firstName: z.string().trim().min(1, 'Required'),
  lastName: z.string().trim().min(1, 'Required'),
  email: z.email(),
  password: z.string().min(6, 'At least 6 characters')
})

type SignUpForm = z.infer<typeof signUpForm>

export function SignUp () {
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<SignUpForm>({
    resolver: zodResolver(signUpForm)
  })

  const { mutateAsync: registerUserFn } = useMutation({
    mutationFn: registerUser
  })

  async function handleSignUp (data: SignUpForm) {
    try {
      await registerUserFn(data)

      toast.success('Account created! Sign in to choose your starter.')

      await signIn({ email: data.email, returnTo: '/my-pokemon' })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Failed to register user.')
    }
  }

  return (
    <div>
      <Seo
        title='Sign Up'
        description='SignUn to start managing your Pokedex'
        name='pokemon.app'
        type='manager'
      />
      <div className='p-8'>
        <Button variant='ghost' asChild className='absolute right-8 top-8'>
          <Link to='/auth/sign-in'>
            Fazer login
          </Link>
        </Button>
        <div className='flex w-[350px] flex-col justify-center gap-6'>
          <div className='flex flex-col gap-2 text-center'>
            <h1 className='text-2xl font-semibold tracking-tight'>
              Create an account for free
            </h1>
            <p className='text-sm text-muted-foreground'>
              Sign Up and start to follow up your Pokedex.
            </p>
          </div>
          <form onSubmit={handleSubmit(handleSignUp)} className='space-y-4'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-2'>
                <Label htmlFor='firstName'>First name</Label>
                <Input id='firstName' autoComplete='given-name' {...register('firstName')} />
                {errors.firstName && <p className='text-xs text-destructive'>{errors.firstName.message}</p>}
              </div>
              <div className='space-y-2'>
                <Label htmlFor='lastName'>Last name</Label>
                <Input id='lastName' autoComplete='family-name' {...register('lastName')} />
                {errors.lastName && <p className='text-xs text-destructive'>{errors.lastName.message}</p>}
              </div>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='email'>Seu e-mail</Label>
              <Input type='email' id='email' autoComplete='email' {...register('email')} />
              {errors.email && <p className='text-xs text-destructive'>{errors.email.message}</p>}
            </div>
            <div className='space-y-2'>
              <Label htmlFor='password'>Password</Label>
              <Input type='password' id='password' autoComplete='new-password' {...register('password')} />
              {errors.password && <p className='text-xs text-destructive'>{errors.password.message}</p>}
            </div>
            <Button type='submit' className='w-full' disabled={isSubmitting}>
              Sign Up
            </Button>

            <p className='px-6 text-center text-sm leading-relaxed text-muted-foreground'>
              By continuing, you agree with our{' '}
              <a href='' className='underline underline-offset-4'>
                terms of service
              </a>{' '} and {' '}
              <a href='' className='underline underline-offset-4'>
                privacy policy.
              </a>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
