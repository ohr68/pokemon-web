import { useAuth } from 'react-oidc-context'
import { Link } from 'react-router-dom'
import { ChevronDown, LogIn, LogOut, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signIn } from '@/lib/auth.ts'
import { useTrainerLevel } from '@/hooks/use-trainer-level.ts'
import { useWallet } from '@/hooks/use-wallet.ts'
import { CoinAmount } from '@/components/coin-amount.tsx'

export function AccountMenu () {
  const auth = useAuth()
  const level = useTrainerLevel()
  const wallet = useWallet()

  if (auth.isLoading) {
    return null
  }

  if (!auth.isAuthenticated) {
    return (
      <Button variant='outline' onClick={() => signIn()}>
        <LogIn className='h-4 w-4' />
        <span className='sr-only sm:not-sr-only'>Entrar</span>
      </Button>
    )
  }

  const profile = auth.user?.profile
  const name = profile?.given_name ?? profile?.preferred_username ?? 'Trainer'

  // Leaving for Keycloak's sign-out discards the page and its cached data.
  async function handleSignOut () {
    await auth.signoutRedirect()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' className='flex items-center gap-2'>
          <span className='max-w-32 truncate'>{name}</span>
          {level.data && (
            <span className='rounded-full bg-primary px-1.5 py-0.5 text-[0.65rem] font-bold leading-none text-primary-foreground'>
              Nv. {level.data.level}
            </span>
          )}
          <ChevronDown className='h-4 w-4' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        <DropdownMenuLabel className='flex flex-col'>
          <span>{name}</span>
          <span className='text-xs font-normal text-muted-foreground'>{profile?.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to='/trainer'>
            <UserRound className='h-4 w-4' />
            Meu treinador
            {level.data && <span className='ml-auto text-xs text-muted-foreground'>Nv. {level.data.level}</span>}
          </Link>
        </DropdownMenuItem>
        {wallet.data && (
          <DropdownMenuItem asChild>
            <Link to='/shop'>
              <span className='flex-1'>Moedas</span>
              <CoinAmount amount={wallet.data.balance} className='text-xs' />
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive' onClick={handleSignOut}>
          <LogOut className='h-4 w-4' />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
