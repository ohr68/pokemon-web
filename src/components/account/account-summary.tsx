import type { Trainer } from '@/@types/pokehub.ts'
import type { TrainerLevel } from '@/api/pokehub/progression.ts'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { TrainerAvatar } from './trainer-avatar.tsx'
import { XpBar } from './xp-bar.tsx'

export interface AccountSummaryProps {
  trainer?: Trainer
  name: string
  email?: string
  level?: TrainerLevel
  coins?: number
}

// The top of the account menu: who is signed in, their level and their coins.
export function AccountSummary ({ trainer, name, email, level, coins }: AccountSummaryProps) {
  return (
    <div className='flex flex-col gap-3 p-2'>
      <div className='flex items-center gap-3'>
        <TrainerAvatar trainer={trainer} name={name} className='size-12 text-lg' />
        <div className='flex min-w-0 flex-col'>
          <span className='truncate text-sm font-semibold'>{name}</span>
          {email && <span className='truncate text-xs text-muted-foreground'>{email}</span>}
        </div>
      </div>

      {level && (
        <div className='flex flex-col gap-1'>
          <div className='flex items-baseline justify-between gap-2 text-xs'>
            <span className='font-semibold'>Nível {level.level}</span>
            <span className='tabular-nums text-muted-foreground'>
              {level.xpForNextLevel === null ? `${level.totalXp} XP` : `${level.xpIntoLevel} / ${level.xpForNextLevel} XP`}
            </span>
          </div>
          <XpBar level={level} className='h-2' />
        </div>
      )}

      {coins !== undefined && (
        <div className='flex items-center justify-between text-xs'>
          <span className='text-muted-foreground'>Moedas</span>
          <CoinAmount amount={coins} className='text-sm' />
        </div>
      )}
    </div>
  )
}
