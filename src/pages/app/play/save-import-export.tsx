import { useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight, Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { ensureSaveFamily, saveFamilyOf } from '@/lib/gen3/save-games.ts'
import { downloadFile, prepareImportedSave } from '@/lib/gen3/save-import.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { backUpSave } from '@/lib/gen3/save-sync.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { DeviceGuide } from './device-guide.tsx'
import { useGameConnection } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { ImportPreview, type PendingImport } from './import-preview.tsx'
import { saveBackupsQueryKey } from './save-query-keys.ts'

export interface SaveImportExportProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// Moves the save between this page and other emulators, flash carts and cartridges. They all
// read and write the same raw save file, so a download and an upload cover them.
export function SaveImportExport ({ emulator }: SaveImportExportProps) {
  const queryClient = useQueryClient()
  const game = useGameConnection()
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<PendingImport | null>(null)
  const [isWorking, setIsWorking] = useState(false)

  async function handleFile (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const prepared = prepareImportedSave(await file.arrayBuffer(), saveFamilyOf(game.slug))
      // Refused here, before it's stored as a backup this game could later restore.
      ensureSaveFamily(game.slug, prepared.family)
      setPending({ ...prepared, fileName: file.name })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível ler esse arquivo.')
    }
  }

  // Stores it as a backup; when asked, also loads it into the game (after backing up the
  // save the game has now, so nothing is lost).
  async function handleImport (loadIntoGame: boolean) {
    if (!pending) return

    // Started inside the click, so the browser allows the game's sound.
    const started = loadIntoGame ? emulator.current?.start() : undefined
    setIsWorking(true)
    const release = await waitForSave()

    try {
      await backUpSave(game, pending.bytes, `Importado: ${pending.fileName}`)

      if (loadIntoGame && emulator.current) {
        await started
        const current = await emulator.current.getSave().catch(() => null)
        if (current && isGen3Save(current)) await backUpSave(game, current)
        await emulator.current.restoreSave(pending.bytes)
      }

      toast.success(loadIntoGame
        ? 'Save importado e carregado. O jogo reiniciou a partir dele.'
        : 'Save importado nos seus backups do PokeHub.')
      setPending(null)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível importar.'))
    } finally {
      release()
      setIsWorking(false)
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) })
    }
  }

  // The game's own save as a file: the last time the player saved in the game.
  async function handleExport () {
    if (!emulator.current) return

    const started = emulator.current.start()
    try {
      await started
      const save = await emulator.current.getSave()
      downloadFile(save, `${game.name}.sav`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível exportar o save.')
    }
  }

  return (
    <div className='flex flex-col gap-3'>
      <input ref={input} type='file' accept='.sav,.srm,.fla,.bin' className='hidden' onChange={handleFile} />

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='flex items-center gap-2 text-sm font-medium'>
          <ArrowLeftRight className='size-4' /> Levar o save para outro emulador ou console
        </span>
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' variant='outline' disabled={isWorking} onClick={() => input.current?.click()}>
            <Upload className='size-4' /> Importar save
          </Button>
          <Button size='sm' variant='outline' disabled={isWorking} onClick={handleExport}>
            <Download className='size-4' /> Exportar save atual
          </Button>
        </div>
      </div>

      {pending && <ImportPreview pending={pending} isWorking={isWorking} onImport={handleImport} onCancel={() => setPending(null)} />}

      <DeviceGuide />
    </div>
  )
}

function isGen3Save (bytes: ArrayBuffer) {
  try {
    readGen3Save(bytes)
    return true
  } catch {
    return false
  }
}
