import { useState, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { boxPokemon, getGen3Data, withdrawFromGame } from '@/lib/gen3/box-transfer.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { readGameSave, saveFamilyOf } from '@/lib/gen3/save-games.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { backUpSave, catchKeyFor, levelFromExperience, nicknameFor } from '@/lib/gen3/save-sync.ts'
import { boxPosition } from '@/lib/gen3/save-writer.ts'
import { finishTransfer } from '@/lib/gen3/transfer-journal.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { useGameConnection } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { deliveriesQueryKey, saveBackupsQueryKey } from './save-query-keys.ts'
import { settleTransfer } from './settle-transfer.ts'

export interface BoxPokemonChoice {
  catchKey: string
  speciesId: number
  speciesName: string
  nickname: string | null
  level: number
  isShiny: boolean
  box: number
  slot: number
}

// Reads the PC boxes and sends the chosen Pokémon to the hub. It changes the save, so it's
// backed up before and after, and the game restarts from the changed save.
export function useBoxTransfer (emulator: RefObject<GbaEmulatorHandle | null>) {
  const queryClient = useQueryClient()
  const game = useGameConnection()
  const [isWorking, setIsWorking] = useState(false)
  const [boxes, setBoxes] = useState<BoxPokemonChoice[] | null>(null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())

  // Reads the game's last in-game save, settles any transfer cut short before, and backs the
  // save up before anything changes it.
  async function readAndBackUp (): Promise<ArrayBuffer> {
    const save = await emulator.current!.getSave()
    readGameSave(game.slug, save)
    if (await settleTransfer(game, save)) await refresh()
    await backUpSave(game, save)
    return save
  }

  // The changed save is in the game: the transfer is complete, and PokeHub keeps a copy right
  // away instead of after the next sync. That copy failing doesn't undo the transfer.
  async function finish (changed: ArrayBuffer, label: string) {
    finishTransfer(game, readGen3Save(changed, saveFamilyOf(game.slug)))

    try {
      await backUpSave(game, changed, label)
    } catch {
      toast.warning('A transferência deu certo, mas o backup do save novo falhou. Ele vai no próximo sync.')
    }
  }

  async function refresh () {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: deliveriesQueryKey(game) }),
      queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) }),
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
        if (current) await settleTransfer(game, current)
      } catch {
        // Kept for next time.
      }
    } finally {
      release()
      setIsWorking(false)
      await refresh()
    }
  }

  const handleReadBoxes = () => run(async () => {
    const save = readGameSave(game.slug, await emulator.current!.getSave())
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
    const changed = await withdrawFromGame(game, await readAndBackUp(), [...chosen])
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

  return { isWorking, boxes, chosen, toggle, handleReadBoxes, handleWithdraw }
}
