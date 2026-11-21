import { ArrowLeftRight, Award, Egg, Sparkle, Sparkles, Star, TrendingUp } from 'lucide-react'
import type { XpReason } from '@/api/pokehub/progression.ts'
import { useTrainerLevel } from '@/hooks/use-trainer-level.ts'

const REASONS: Record<XpReason, { label: string, icon: typeof Star }> = {
  chose_starter: { label: 'Escolheu o Pokémon inicial', icon: Egg },
  caught_pokemon: { label: 'Capturou um Pokémon', icon: Star },
  caught_shiny: { label: 'Capturou um shiny', icon: Sparkles },
  new_species: { label: 'Nova espécie na Pokédex', icon: Sparkle },
  traded: { label: 'Fez uma troca', icon: ArrowLeftRight },
  evolved: { label: 'Um Pokémon evoluiu', icon: TrendingUp },
  earned_badge: { label: 'Conquistou uma insígnia', icon: Award }
}

// The trainer's level, the way to the next one, and the latest XP earned.
export function TrainerLevelCard () {
  const { data } = useTrainerLevel()

  if (!data) return null

  const isMax = data.xpForNextLevel === null
  const share = isMax ? 1 : data.xpIntoLevel / data.xpForNextLevel!

  return (
    <section className='flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:gap-6'>
      <div className='flex items-center gap-4 sm:w-80 sm:shrink-0'>
        <div className='flex size-16 shrink-0 flex-col items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30'>
          <span className='text-[0.6rem] font-semibold uppercase tracking-wider opacity-80'>Nível</span>
          <span className='text-2xl font-bold leading-none'>{data.level}</span>
        </div>
        <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
          <div className='flex items-baseline justify-between gap-2 text-sm'>
            <span className='font-semibold'>Treinador nível {data.level}</span>
            <span className='text-xs tabular-nums text-muted-foreground'>
              {isMax ? `${data.totalXp} XP` : `${data.xpIntoLevel} / ${data.xpForNextLevel} XP`}
            </span>
          </div>
          <div className='h-2.5 overflow-hidden rounded-full bg-muted'>
            <div className='h-full rounded-full bg-primary transition-[width] duration-700' style={{ width: `${share * 100}%` }} />
          </div>
          <span className='text-xs text-muted-foreground'>
            {isMax ? 'Nível máximo!' : `Faltam ${data.xpForNextLevel! - data.xpIntoLevel} XP para o nível ${data.level + 1}`}
          </span>
        </div>
      </div>

      <div className='flex min-w-0 flex-1 flex-col gap-1.5 border-t pt-3 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0'>
        <span className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>XP recente</span>
        {data.recentXp.length === 0 && (
          <p className='text-sm text-muted-foreground'>Capture, troque e evolua Pokémon para ganhar XP.</p>
        )}
        <ul className='flex flex-col gap-1'>
          {data.recentXp.slice(0, 4).map((entry, index) => {
            const { label, icon: Icon } = REASONS[entry.reason] ?? { label: entry.reason, icon: Star }
            return (
              <li key={`${entry.earnedOnUtc}-${index}`} className='flex items-center gap-2 text-sm'>
                <Icon className='size-4 shrink-0 text-muted-foreground' />
                <span className='flex-1 truncate'>{label}</span>
                <span className='font-semibold tabular-nums text-primary'>+{entry.amount}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
