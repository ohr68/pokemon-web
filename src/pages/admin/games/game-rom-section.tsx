import { useState } from 'react'
import { toast } from 'sonner'
import { uploadGameFile, type ManagedGame } from '@/api/pokehub/games.ts'
import { readRomInfo } from '@/lib/rom-storage.ts'
import { AdminSection } from './admin-section.tsx'
import { FilePicker } from './file-picker.tsx'
import { failed } from './use-game.ts'

function formatSize (bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}

export function GameRomSection ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
  const rom = game.files.find((f) => f.kind === 'Rom')
  const [progress, setProgress] = useState<number | null>(null)

  async function upload (file: File) {
    // Checked here first, so a wrong file isn't uploaded only to be refused by the player.
    const info = readRomInfo(await file.arrayBuffer())
    if (!info) {
      toast.error('Este arquivo não parece ser uma ROM de GBA.')
      return
    }

    setProgress(0)
    try {
      await uploadGameFile(game.id, 'rom', file, setProgress)
      toast.success(`ROM enviada: ${info.title} (${info.gameCode}). Os treinadores baixam a nova versão na próxima visita.`)
      await onChanged()
    } catch (error) {
      failed(error, 'Não foi possível enviar a ROM.')
    } finally {
      setProgress(null)
    }
  }

  return (
    <AdminSection title='ROM' description='O jogo que os treinadores jogam no emulador. Fica no PokeHub e só pode ser baixado por quem entrou; cada navegador guarda uma cópia até você enviar outra.'>
      {rom
        ? (
          <dl className='grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm'>
            <dt className='text-muted-foreground'>Arquivo</dt><dd className='truncate font-medium'>{rom.fileName}</dd>
            <dt className='text-muted-foreground'>Tamanho</dt><dd>{formatSize(rom.sizeBytes)}</dd>
            <dt className='text-muted-foreground'>SHA-256</dt><dd className='truncate font-mono text-xs'>{rom.sha256}</dd>
            <dt className='text-muted-foreground'>Enviada em</dt><dd>{new Date(rom.uploadedOnUtc).toLocaleString()}</dd>
          </dl>
          )
        : <p className='text-sm text-muted-foreground'>Ainda sem ROM: os treinadores veem o jogo, mas não conseguem jogar.</p>}

      {progress !== null && (
        <div className='h-2 overflow-hidden rounded-full bg-muted'>
          <div className='h-full bg-primary transition-[width]' style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}

      <div><FilePicker accept='.gba' label={rom ? 'Trocar ROM' : 'Enviar ROM'} disabled={progress !== null} onFile={upload} /></div>
    </AdminSection>
  )
}
