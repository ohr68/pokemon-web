import { useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight, Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { backUpSave } from '@/lib/gen3/firered-sync.ts'
import { downloadFile, prepareImportedSave, type PreparedSave } from '@/lib/gen3/save-import.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { saveBackupsQueryKey } from './save-backups.tsx'

export interface SaveImportExportProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

interface Pending extends PreparedSave {
  fileName: string
}

// Moves the save between this page and other emulators, flash carts and cartridges. They all
// read and write the same raw save file, so a download and an upload cover them.
export function SaveImportExport ({ emulator }: SaveImportExportProps) {
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [isWorking, setIsWorking] = useState(false)

  async function handleFile (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      setPending({ ...prepareImportedSave(await file.arrayBuffer()), fileName: file.name })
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
    const release = await waitForSave()
    setIsWorking(true)

    try {
      await backUpSave(pending.bytes, `Importado: ${pending.fileName}`)

      if (loadIntoGame && emulator.current) {
        await started
        const current = await emulator.current.getSave().catch(() => null)
        if (current && isGen3Save(current)) await backUpSave(current)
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
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey })
    }
  }

  // The game's own save as a file: the last time the player saved in the game.
  async function handleExport () {
    if (!emulator.current) return

    const started = emulator.current.start()
    try {
      await started
      const save = await emulator.current.getSave()
      downloadFile(save, 'Pokemon FireRed.sav')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível exportar o save.')
    }
  }

  return (
    <div className='flex flex-col gap-3 rounded-lg border p-3'>
      <input ref={input} type='file' accept='.sav,.srm,.fla,.bin' className='hidden' onChange={handleFile} />

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='flex items-center gap-2 text-sm font-medium'>
          <ArrowLeftRight className='size-4' /> Levar o save para outro emulador ou console
        </span>
        <div className='flex gap-2'>
          <Button size='sm' variant='outline' disabled={isWorking} onClick={() => input.current?.click()}>
            <Upload className='size-4' /> Importar save
          </Button>
          <Button size='sm' variant='outline' disabled={isWorking} onClick={handleExport}>
            <Download className='size-4' /> Exportar save atual
          </Button>
        </div>
      </div>

      {pending && (
        <div className='flex flex-col gap-2 rounded-lg border border-sky-500/40 bg-sky-500/5 p-3 text-sm'>
          <p>
            <strong>{pending.fileName}</strong>: treinador <strong>{pending.summary.playerName || '?'}</strong> (ID{' '}
            {String(pending.summary.trainerId).padStart(5, '0')}), {pending.summary.badges} insígnias,{' '}
            {pending.summary.pokemon} Pokémon.
          </p>
          {pending.notes.map((note) => <p key={note} className='text-xs text-muted-foreground'>{note}</p>)}
          <div className='flex flex-wrap gap-2'>
            <Button size='sm' disabled={isWorking} onClick={() => handleImport(true)}>Guardar e carregar no jogo</Button>
            <Button size='sm' variant='outline' disabled={isWorking} onClick={() => handleImport(false)}>Só guardar no PokeHub</Button>
            <Button size='sm' variant='ghost' disabled={isWorking} onClick={() => setPending(null)}>Cancelar</Button>
          </div>
        </div>
      )}

      <details className='text-xs text-muted-foreground'>
        <summary className='cursor-pointer'>Como usar com cada aparelho</summary>
        <ul className='mt-2 flex list-disc flex-col gap-1.5 pl-5'>
          <li>
            <strong>Emuladores (mGBA, VisualBoyAdvance, myBoy, Pizza Boy, Delta):</strong> o save é o arquivo
            .sav com o mesmo nome da ROM, ao lado dela ou na pasta de saves. Exporte daqui e troque por ele; ou
            importe o .sav de lá.
          </li>
          <li>
            <strong>RetroArch:</strong> o save fica na pasta saves, como .srm com o nome da ROM. É o mesmo
            formato: renomeie de .sav para .srm (e vice-versa).
          </li>
          <li>
            <strong>Flash carts (EverDrive, EZ-Flash):</strong> os saves ficam no cartão SD (pasta SAVER ou
            SAVES), com o nome da ROM. Copie o .sav exportado para lá, ou importe o de lá.
          </li>
          <li>
            <strong>3DS (Virtual Console):</strong> o save fica numa área interna do console, assinada com as
            chaves dele, e só o GodMode9 tira e põe de volta.
            <ol className='mt-1 list-decimal pl-5'>
              <li>Abra o FireRed no 3DS, salve e feche.</li>
              <li>
                No GodMode9, no drive <code>S:</code>, aperte A em <code>agbsave.bin</code> e escolha a opção de
                dump do save do GBA VC. O GodMode9 mostra onde gravou o arquivo no cartão.
              </li>
              <li>Abra o ftpd no 3DS, baixe esse arquivo no computador por FTP e importe aqui (com ou sem o cabeçalho do 3DS).</li>
              <li>
                Para levar de volta: exporte daqui, envie o .sav ao cartão pelo FTP, abra o jogo uma vez, copie o
                .sav no GodMode9 (ele vai para a área de transferência) e use a opção de inject em
                <code> agbsave.bin</code>.
              </li>
            </ol>
            Antes de injetar, guarde um dump do save atual. O drive <code>S:</code> é protegido porque mexer nele
            errado pode estragar o console. O jogo precisa ter sido instalado com save de 1024 kbit (128 KB).
          </li>
          <li>
            <strong>Cartucho original:</strong> precisa de um leitor USB (GBxCart RW, GB Operator) e o programa
            dele (FlashGBX, por exemplo) para ler o save como .sav e para gravar um .sav de volta.
          </li>
          <li>
            Salve dentro do jogo antes de exportar: estados rápidos (save states) não vão para o arquivo.
          </li>
        </ul>
      </details>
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
