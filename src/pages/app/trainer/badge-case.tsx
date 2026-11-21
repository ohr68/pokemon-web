import { useQuery } from '@tanstack/react-query'
import { Award } from 'lucide-react'
import { fetchMyBadges, type GameBadges } from '@/api/pokehub/progression.ts'
import { KANTO_BADGES } from '@/lib/gen3/kanto-badges.ts'
import { cn } from '@/lib/utils.ts'

// Each Kanto badge's color, roughly as in the games; other games' badges use the theme color.
const BADGE_COLORS: Record<string, string> = {
  boulder: 'text-stone-400',
  cascade: 'text-sky-400',
  thunder: 'text-amber-400',
  rainbow: 'text-emerald-400',
  soul: 'text-fuchsia-400',
  marsh: 'text-yellow-300',
  volcano: 'text-red-500',
  earth: 'text-lime-500'
}

const KANTO_CODES = KANTO_BADGES.map((b) => b.code as string)

// One row of slots per game: earned badges in color, the rest still to win.
export function BadgeCase () {
  const { data } = useQuery({ queryKey: ['pokehub', 'me', 'badges'], queryFn: fetchMyBadges, refetchInterval: 30_000 })

  if (!data) return null

  return (
    <section className='flex flex-col gap-4'>
      <h2 className='text-xl font-semibold'>Insígnias</h2>

      {data.length === 0 && (
        <p className='rounded-xl border p-5 text-sm text-muted-foreground'>
          Sincronize um jogo para trazer suas insígnias de ginásio para cá.
        </p>
      )}

      {data.map((game) => <GameBadgeRow key={game.gameId} game={game} />)}
    </section>
  )
}

function GameBadgeRow ({ game }: { game: GameBadges }) {
  // Kanto games show the badges in gym order, with the ones still missing.
  const isKanto = game.badges.every((b) => KANTO_CODES.includes(b.code)) && game.totalBadges === KANTO_CODES.length
  const slots = isKanto
    ? KANTO_BADGES.map((b) => ({ code: b.code as string, name: b.name as string, earned: game.badges.find((e) => e.code === b.code) }))
    : [
        ...game.badges.map((b) => ({ code: b.code, name: b.name, earned: b })),
        ...Array.from({ length: Math.max(game.totalBadges - game.badges.length, 0) }, (_, i) => ({ code: `missing-${i}`, name: '?', earned: undefined }))
      ]

  return (
    <div className='flex flex-col gap-3 rounded-2xl border p-5'>
      <div className='flex items-baseline justify-between'>
        <span className='font-semibold'>{game.gameName}</span>
        <span className='text-sm text-muted-foreground'>{game.badges.length} de {game.totalBadges}</span>
      </div>
      <div className='grid grid-cols-4 gap-3 sm:grid-cols-8'>
        {slots.map((slot) => (
          <div key={slot.code} className='flex flex-col items-center gap-1 text-center' title={slot.earned ? `${slot.name} · ${new Date(slot.earned.earnedOnUtc).toLocaleDateString()}` : slot.name}>
            <span className={cn('flex size-12 items-center justify-center rounded-full ring-1', slot.earned ? 'bg-muted ring-border' : 'border border-dashed ring-transparent')}>
              <Award className={cn('size-7', slot.earned ? (BADGE_COLORS[slot.code] ?? 'text-primary') : 'text-muted-foreground/30')} />
            </span>
            <span className={cn('line-clamp-2 text-[0.65rem] leading-tight', slot.earned ? 'text-foreground' : 'text-muted-foreground')}>
              {slot.name.replace('Insígnia ', '')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
