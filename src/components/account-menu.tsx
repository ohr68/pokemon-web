import { useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { Link } from 'react-router-dom'
import { Camera, ChevronDown, Coins, LogIn, LogOut, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signIn } from '@/lib/auth.ts'
import { useTrainer } from '@/hooks/use-trainer.ts'
import { useTrainerLevel } from '@/hooks/use-trainer-level.ts'
import { useWallet } from '@/hooks/use-wallet.ts'
import { AnimatedCoinAmount } from '@/components/rewards/animated-coin-amount.tsx'
import { GainBubble } from '@/components/rewards/gain-bubble.tsx'
import { useGain } from '@/hooks/use-gain.ts'
import { AccountSummary } from './account/account-summary.tsx'
import { AvatarPickerDialog } from './account/avatar-picker-dialog.tsx'
import { TrainerAvatar } from './account/trainer-avatar.tsx'
import { XpBar } from './account/xp-bar.tsx'

export function AccountMenu () {
  const auth = useAuth()
  const level = useTrainerLevel()
  const wallet = useWallet()
  const trainer = useTrainer()
  const xpGain = useGain(level.data?.totalXp)
  const [isPickingAvatar, setIsPickingAvatar] = useState(false)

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
    <>
      {/* Not modal: a modal menu would hold the page's focus lock while the picture dialog opens. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' aria-label={`Conta de ${name}`} className='h-11 gap-2 px-2 sm:px-2.5'>
            <TrainerAvatar trainer={trainer.data} name={name} className='size-8 text-sm' />

            <span className='flex w-16 flex-col gap-1 min-[360px]:w-24 md:w-28'>
              <span className='flex items-center justify-between gap-1'>
                <span className='truncate text-xs font-semibold'>{name}</span>
                {level.data && (
                  <span className='shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[0.6rem] font-bold leading-none text-primary-foreground'>
                    Nv. {level.data.level}
                  </span>
                )}
              </span>
              <span className='relative block'>
                <XpBar level={level.data} className='h-1' />
                <GainBubble gain={xpGain} suffix=' XP' className='bg-primary text-primary-foreground' />
              </span>
            </span>

            {wallet.data && <AnimatedCoinAmount amount={wallet.data.balance} compact className='text-xs' />}
            <ChevronDown className='hidden size-4 sm:block' />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align='end' className='w-64'>
          <AccountSummary
            trainer={trainer.data}
            name={name}
            email={profile?.email}
            level={level.data}
            coins={wallet.data?.balance}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setIsPickingAvatar(true)}>
            <Camera className='h-4 w-4' />
            Trocar foto
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to='/trainer'>
              <UserRound className='h-4 w-4' />
              Meu treinador
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to='/shop'>
              <Coins className='h-4 w-4' />
              Loja
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive' onClick={handleSignOut}>
            <LogOut className='h-4 w-4' />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AvatarPickerDialog open={isPickingAvatar} onOpenChange={setIsPickingAvatar} trainer={trainer.data} />
    </>
  )
}
