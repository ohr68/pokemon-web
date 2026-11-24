import { Award } from 'lucide-react'
import { type GameBadges } from '@/api/pokehub/progression.ts'
import { findBadgeSet } from '@/lib/gen3/badges.ts'
import { cn } from '@/lib/utils.ts'
import { shortGameName } from '@/lib/game-names.ts'

// Each badge's color, roughly as in the games; unknown games' badges use the theme color.
const BADGE_COLORS: Record<string, string> = {
  boulder: 'text-stone-400',
  cascade: 'text-sky-400',
  thunder: 'text-amber-400',
  rainbow: 'text-emerald-400',
  soul: 'text-fuchsia-400',
  marsh: 'text-yellow-300',
  volcano: 'text-red-500',
  earth: 'text-lime-500',
  stone: 'text-stone-400',
  knuckle: 'text-orange-400',
  dynamo: 'text-amber-400',
  heat: 'text-red-500',
  balance: 'text-rose-300',
  feather: 'text-sky-300',
  mind: 'text-fuchsia-400',
  rain: 'text-blue-400'
}

export function GameBadgeRow ({ game }: { game: GameBadges }) {
  // A known region shows its badges in gym order, with the ones still missing.
  const region = findBadgeSet(game.badges.map((b) => b.code), game.totalBadges)
  const slots = region
    ? region.map((b) => ({ code: b.code, name: b.name, earned: game.badges.find((e) => e.code === b.code) }))
    : [
        ...game.badges.map((b) => ({ code: b.code, name: b.name, earned: b })),
        ...Array.from({ length: Math.max(game.totalBadges - game.badges.length, 0) }, (_, i) => ({ code: `missing-${i}`, name: '?', earned: undefined }))
      ]

  return (
    <div className='flex flex-col gap-3 rounded-2xl border p-5'>
      <div className='flex items-baseline justify-between'>
        <span className='font-semibold'>{shortGameName(game.gameName)}</span>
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
