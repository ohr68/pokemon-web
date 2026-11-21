import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Swords } from 'lucide-react'
import type { BattleData } from '@/@types/pokehub.ts'
import { getGen3Data } from '@/lib/gen3/firered-transfer.ts'

const NATURES = [
  'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty',
  'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
  'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive',
  'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
  'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'
]

// In the order the games store IVs and EVs.
const STATS = ['HP', 'Atk', 'Def', 'Spe', 'SpA', 'SpD']

// What the game last reported about this Pokémon. Closed by default, to keep the cards short.
export function BattleDataPanel ({ json }: { json: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const data = useMemo(() => parse(json), [json])
  const gen3 = useQuery({ queryKey: ['pokedex', 'gen3'], queryFn: getGen3Data, enabled: isOpen, staleTime: Infinity })
  const moveById = useMemo(() => new Map(gen3.data?.moves.map((m) => [m.id, m])), [gen3.data])

  if (!data) return null

  const current = data.stats && [data.stats.maxHp, data.stats.attack, data.stats.defense, data.stats.speed, data.stats.specialAttack, data.stats.specialDefense]

  return (
    <details className='rounded-lg border p-2 text-sm' onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary className='flex cursor-pointer items-center gap-2 font-medium'>
        <Swords className='size-4' /> Battle data
      </summary>

      <div className='mt-3 flex flex-col gap-3'>
        <dl className='grid grid-cols-2 gap-x-3 gap-y-1 text-xs'>
          <Fact label='Nature' value={NATURES[data.nature] ?? '?'} />
          <Fact label='Friendship' value={String(data.friendship)} />
          <Fact label='Ability slot' value={String(data.abilitySlot + 1)} />
          <Fact label='Held item' value={data.heldItemId ? `#${data.heldItemId}` : 'None'} />
          {data.stats && <Fact label='HP now' value={`${data.stats.currentHp}/${data.stats.maxHp}`} />}
        </dl>

        <ul className='flex flex-col gap-1 text-xs'>
          {data.moves.map((move) => {
            const known = moveById.get(move.id)
            const maxPp = known ? Math.floor(known.pp * (5 + move.ppUps) / 5) : null

            return (
              <li key={move.id} className='flex justify-between gap-2 rounded bg-muted/50 px-2 py-1'>
                <span className='truncate font-medium'>{known ? moveName(known.name) : `Move #${move.id}`}</span>
                <span className='shrink-0 tabular-nums text-muted-foreground'>{move.pp}{maxPp !== null && `/${maxPp}`} PP</span>
              </li>
            )
          })}
        </ul>

        <table className='w-full text-center text-xs tabular-nums'>
          <thead>
            <tr className='text-muted-foreground'>
              <th />
              {STATS.map((stat) => <th key={stat} className='font-medium'>{stat}</th>)}
            </tr>
          </thead>
          <tbody>
            {current && <StatRow label='Stat' values={current} />}
            <StatRow label='IV' values={data.ivs} />
            <StatRow label='EV' values={data.evs} />
          </tbody>
        </table>
      </div>
    </details>
  )
}

function Fact ({ label, value }: { label: string, value: string }) {
  return (
    <div className='flex justify-between gap-2'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='font-medium'>{value}</dd>
    </div>
  )
}

function StatRow ({ label, values }: { label: string, values: number[] }) {
  return (
    <tr>
      <th className='text-left font-medium text-muted-foreground'>{label}</th>
      {values.map((value, index) => <td key={STATS[index]}>{value}</td>)}
    </tr>
  )
}

// "tail-whip" reads as "Tail Whip", as in the games.
function moveName (name: string) {
  return name.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function parse (json: string): BattleData | null {
  try {
    return JSON.parse(json) as BattleData
  } catch {
    return null
  }
}
