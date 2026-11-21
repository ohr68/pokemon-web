import { useQuery } from '@tanstack/react-query'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchMe } from '@/api/pokehub/trainer.ts'
import { useTrainerLevel } from '@/hooks/use-trainer-level.ts'
import { TrainerLevelCard } from './trainer-level.tsx'
import { TrainerStatsGrid } from './trainer-stats.tsx'
import { TrophyShelf } from './trophy-shelf.tsx'
import { BadgeCase } from './badge-case.tsx'
import { GameStatsSection } from './game-stats.tsx'
import { WalletCard } from './wallet-card.tsx'

// The trainer's own page: level, stats and trophies (more to come: badges, coins).
export function Trainer () {
  const trainer = useQuery({ queryKey: ['pokehub', 'me', 'trainer'], queryFn: fetchMe, retry: false })
  const level = useTrainerLevel()

  if (trainer.isLoading || level.isLoading) return <PageLoading />

  return (
    <>
      <Seo title='Meu treinador' description='Nível, moedas, estatísticas, insígnias e troféus' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-6xl flex-col gap-6'>
        <h1 className='text-3xl font-bold tracking-tight'>{trainer.data?.name ?? 'Meu treinador'}</h1>

        <TrainerLevelCard />

        <WalletCard />

        {level.data && <TrainerStatsGrid stats={level.data.stats} />}

        <GameStatsSection />

        <BadgeCase />

        <TrophyShelf />
      </div>
    </>
  )
}
