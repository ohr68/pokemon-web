import { useState, type RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { backUpSave, catchKeyFor, levelFromExperience, nicknameFor } from '@/lib/gen3/firered-sync.ts'
import {
  boxPokemon,
  deliverToFireRed,
  getAwaitingDelivery,
  getGen3Data,
  withdrawFromFireRed,
  type DeliveredPokemon,
  type DeliveryResult
} from '@/lib/gen3/firered-transfer.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { finishTransfer } from '@/lib/gen3/transfer-journal.ts'
import { boxPosition } from '@/lib/gen3/save-writer.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { camelCase, cn } from '@/lib/utils.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { saveBackupsQueryKey } from './save-backups.tsx'
import { settleTransfer } from './settle-transfer.ts'

export const deliveriesQueryKey = ['firered', 'deliveries']

interface BoxPokemonChoice {
  catchKey: string
  speciesId: number
  speciesName: string
  nickname: string | null
  level: number
  isShiny: boolean
  box: number
  slot: number
}

export interface FireRedTransferProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// Moves Pokémon between the hub and the FireRed save, like Pokémon HOME. Both directions
// change the game's save, so each one backs the save up on PokeHub before and after, and
// restarts the game from the changed save.
export function FireRedTransfer ({ emulator }: FireRedTransferProps) {
  const queryClient = useQueryClient()
  const deliveries = useQuery({ queryKey: deliveriesQueryKey, queryFn: getAwaitingDelivery })
  const [isWorking, setIsWorking] = useState(false)
  const [lastDelivery, setLastDelivery] = useState<DeliveryResult | null>(null)
  const [boxes, setBoxes] = useState<BoxPokemonChoice[] | null>(null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())

  // Reads the game's last in-game save, settles any transfer cut short before, and backs the
  // save up before anything changes it.
  async function readAndBackUp (): Promise<ArrayBuffer> {
    const save = await emulator.current!.getSave()
    readGen3Save(save)
    if (await settleTransfer(save)) await refresh()
    await backUpSave(save)
    return save
  }

  // The changed save is in the game: the transfer is complete, and PokeHub keeps a copy right
  // away instead of after the next sync. That copy failing doesn't undo the transfer.
  async function finish (changed: ArrayBuffer, label: string) {
    finishTransfer(readGen3Save(changed))

    try {
      await backUpSave(changed, label)
    } catch {
      toast.warning('A transferência deu certo, mas o backup do save novo falhou. Ele vai no próximo sync.')
    }
  }

  async function refresh () {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: deliveriesQueryKey }),
      queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey }),
      queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    ])
  }

  async function run (action: () => Promise<void>) {
    if (!emulator.current) return

    // Started right away, inside the click, so the browser allows the game's sound.
    const started = emulator.current.start()
    setIsWorking(true)
    const release = await waitForSave()
    try {
      await started
      await action()
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Algo deu errado.'))

      // A transfer recorded on PokeHub whose save didn't reach the game is settled right away
      // against the save the game still has. If that fails too, it's retried on the next read.
      try {
        const current = await emulator.current?.getSave()
        if (current) await settleTransfer(current)
      } catch {
        // Kept for next time.
      }
    } finally {
      release()
      setIsWorking(false)
      await refresh()
    }
  }

  const handleDeliver = () => run(async () => {
    const result = await deliverToFireRed(await readAndBackUp())

    if (result.delivered.length > 0) {
      await emulator.current!.restoreSave(result.save)
      await finish(result.save, 'Depois de uma entrega')
      toast.success(`${result.delivered.length} Pokémon no PC. O jogo reiniciou.`)
    }

    setLastDelivery(result)
  })

  const handleReadBoxes = () => run(async () => {
    const save = readGen3Save(await emulator.current!.getSave())
    const gen3 = await getGen3Data()
    const speciesByIndex = new Map(gen3.species.map((s) => [s.gen3Index, s]))

    setChosen(new Set())
    setBoxes(boxPokemon(save).flatMap((pokemon) => {
      const species = speciesByIndex.get(pokemon.gen3Species)
      if (!species) return []

      return [{
        catchKey: catchKeyFor(pokemon),
        speciesId: species.speciesId,
        speciesName: species.name,
        nickname: nicknameFor(pokemon, species.name),
        level: levelFromExperience(pokemon.experience, gen3.growthRates[species.growthRate ?? '']),
        isShiny: pokemon.isShiny,
        ...boxPosition(pokemon.boxSlot!)
      }]
    }))
  })

  const handleWithdraw = () => run(async () => {
    const changed = await withdrawFromFireRed(await readAndBackUp(), [...chosen])
    await emulator.current!.restoreSave(changed)
    await finish(changed, 'Depois de enviar ao hub')

    toast.success(`${chosen.size} Pokémon foram para o hub do PokeHub. O jogo reiniciou.`)
    setBoxes(null)
    setChosen(new Set())
  })

  function toggle (catchKey: string) {
    const next = new Set(chosen)
    if (next.has(catchKey)) next.delete(catchKey)
    else next.add(catchKey)
    setChosen(next)
  }

  const waiting = deliveries.data ?? []

  return (
    <div className='flex flex-col gap-4 rounded-lg border p-3'>
      <div className='flex flex-col gap-1'>
        <h3 className='text-sm font-medium'>Mover Pokémon entre o PokeHub e o FireRed</h3>
        <p className='text-xs text-muted-foreground'>
          Salve dentro do jogo antes: o jogo reinicia a partir do último save, que ganha um backup no PokeHub
          antes de mudar. Só Pokémon das caixas do PC saem do jogo.
        </p>
      </div>

      <div className='flex flex-col gap-2'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <span className='text-sm'>
            <strong>{waiting.length}</strong> Pokémon aguardando para entrar no FireRed
          </span>
          <Button size='sm' disabled={isWorking || waiting.length === 0} onClick={handleDeliver}>
            <ArrowDownToLine className='size-4' />Colocar no meu PC
          </Button>
        </div>

        {waiting.length > 0 && (
          <div className='grid grid-cols-3 gap-2 sm:grid-cols-6'>
            {waiting.map((p) => <PokemonMini key={p.id} {...p} />)}
          </div>
        )}

        {lastDelivery && lastDelivery.delivered.length > 0 && (
          <DeliveryReceipt delivered={lastDelivery.delivered} onClose={() => setLastDelivery({ ...lastDelivery, delivered: [] })} />
        )}

        {lastDelivery && lastDelivery.notDelivered.length > 0 && (
          <ul className='text-xs text-amber-600 dark:text-amber-400'>
            {lastDelivery.notDelivered.map(({ pokemon, reason }) => (
              <li key={pokemon.id}>
                {pokemon.nickname ?? pokemon.speciesName}: {reason}. Devolva ao hub em Meus Pokémons.
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className='flex flex-col gap-2 border-t pt-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <span className='text-sm'>Enviar Pokémon das caixas do PC para o hub</span>
          <div className='flex gap-2'>
            <Button size='sm' variant='outline' disabled={isWorking} onClick={handleReadBoxes}>
              <ArrowUpFromLine className='size-4' /> {boxes ? 'Ler as caixas de novo' : 'Escolher no meu PC'}
            </Button>
            {boxes && (
              <Button size='sm' disabled={isWorking || chosen.size === 0} onClick={handleWithdraw}>
                Enviar {chosen.size} ao PokeHub
              </Button>
            )}
          </div>
        </div>

        {boxes?.length === 0 && <p className='text-sm text-muted-foreground'>Suas caixas do PC estão vazias.</p>}

        {boxes && boxes.length > 0 && (
          <div className='grid max-h-96 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-6'>
            {boxes.map((p) => (
              <button
                key={p.catchKey}
                type='button'
                aria-pressed={chosen.has(p.catchKey)}
                onClick={() => toggle(p.catchKey)}
                className={cn(
                  'flex flex-col items-center rounded-lg border p-1 transition-colors',
                  chosen.has(p.catchKey) ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-muted'
                )}
              >
                <PokemonMini {...p} />
                <span className='text-[10px] text-muted-foreground'>Caixa {p.box} · {p.slot}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Where each Pokémon went: they arrive in the PC, never the party, so they're easy to miss.
function DeliveryReceipt ({ delivered, onClose }: { delivered: DeliveredPokemon[], onClose: () => void }) {
  return (
    <div className='flex flex-col gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm'>
      <div className='flex items-start justify-between gap-2'>
        <span className='flex items-center gap-2 font-medium'>
          <CheckCircle2 className='size-4 shrink-0 text-emerald-500' /> Entregues no PC do jogo
        </span>
        <button type='button' aria-label='Fechar' onClick={onClose} className='text-muted-foreground hover:text-foreground'>
          <X className='size-4' />
        </button>
      </div>

      <ul className='flex flex-col gap-0.5'>
        {delivered.map((pokemon) => (
          <li key={pokemon.id}>
            <strong>{pokemon.nickname ?? camelCase(pokemon.speciesName)}</strong>: Caixa {pokemon.box}, linha{' '}
            {Math.ceil(pokemon.slot / 6)}, coluna {((pokemon.slot - 1) % 6) + 1}
          </li>
        ))}
      </ul>

      <p className='text-xs text-muted-foreground'>
        Para ver: escolha Continuar, vá a um Centro Pokémon e abra as caixas no PC. Eles não aparecem na sua equipe.
      </p>
      <p className='text-xs text-amber-600 dark:text-amber-400'>
        Salve no jogo para manter. Não carregue um estado rápido antigo: ele volta ao momento antes da entrega e o
        Pokémon some desta partida. Se joga no 3DS, a entrega só chega lá depois de exportar e injetar o save.
      </p>
    </div>
  )
}
