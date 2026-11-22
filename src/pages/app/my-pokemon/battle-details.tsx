import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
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

// What a game last reported about this Pokémon.
export function BattleDetails ({ json }: { json: string }) {
  const data = useMemo(() => parse(json), [json])
  const gen3 = useQuery({ queryKey: ['pokedex', 'gen3'], queryFn: getGen3Data, staleTime: Infinity })
  const moveById = useMemo(() => new Map(gen3.data?.moves.map((m) => [m.id, m])), [gen3.data])

  if (!data) return <p className='text-sm text-muted-foreground'>Não foi possível ler estes dados.</p>

  const current = data.stats && [data.stats.maxHp, data.stats.attack, data.stats.defense, data.stats.speed, data.stats.specialAttack, data.stats.specialDefense]

  return (
    <div className='grid gap-5 md:grid-cols-2'>
      <div className='flex flex-col gap-4'>
        <dl className='grid grid-cols-2 gap-x-5 gap-y-1.5 text-sm'>
          <Fact label='Natureza' value={NATURES[data.nature] ?? '?'} />
          <Fact label='Amizade' value={String(data.friendship)} />
          <Fact label='Habilidade' value={`Slot ${data.abilitySlot + 1}`} />
          <Fact label='Item' value={data.heldItemId ? `#${data.heldItemId}` : 'Nenhum'} />
          {data.stats && <Fact label='HP agora' value={`${data.stats.currentHp}/${data.stats.maxHp}`} />}
        </dl>

        <div className='overflow-x-auto'>
          <table className='w-full text-center text-sm tabular-nums'>
            <thead>
              <tr className='text-xs text-muted-foreground'>
                <th />
                {STATS.map((stat) => <th key={stat} className='px-1 pb-1 font-medium'>{stat}</th>)}
              </tr>
            </thead>
            <tbody>
              {current && <StatRow label='Atributo' values={current} />}
              <StatRow label='IV' values={data.ivs} />
              <StatRow label='EV' values={data.evs} />
            </tbody>
          </table>
        </div>
        {!data.stats && <p className='text-xs text-muted-foreground'>Atributos só aparecem para quem está na equipe: o jogo não os guarda no PC.</p>}
      </div>

      <div className='flex flex-col gap-2'>
        <span className='text-xs font-semibold uppercase tracking-widest text-muted-foreground'>Golpes</span>
        <ul className='grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2 md:grid-cols-1'>
          {data.moves.map((move) => {
            const known = moveById.get(move.id)
            const maxPp = known ? Math.floor(known.pp * (5 + move.ppUps) / 5) : null

            return (
              <li key={move.id} className='flex justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2'>
                <span className='truncate font-medium'>{known ? moveName(known.name) : `Golpe #${move.id}`}</span>
                <span className='shrink-0 tabular-nums text-muted-foreground'>{move.pp}{maxPp !== null && `/${maxPp}`} PP</span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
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
      <th className='pr-2 text-left text-xs font-medium text-muted-foreground'>{label}</th>
      {values.map((value, index) => <td key={STATS[index]} className='px-1 py-0.5'>{value}</td>)}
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
