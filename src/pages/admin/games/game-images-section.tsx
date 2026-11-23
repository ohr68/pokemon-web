import { useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { apiUrl, deleteGameFile, uploadGameFile, type ManagedGame, type ManagedGameFile } from '@/api/pokehub/games.ts'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { AdminSection } from './admin-section.tsx'
import { FilePicker } from './file-picker.tsx'
import { failed } from './use-game.ts'

const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

export function GameImagesSection ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const icon = game.files.find((f) => f.kind === 'Icon')
  const cover = game.files.find((f) => f.kind === 'Cover')
  const screenshots = game.files.filter((f) => f.kind === 'Screenshot')

  async function upload (kind: 'icon' | 'cover' | 'screenshots', file: File) {
    setBusy(kind)
    try {
      await uploadGameFile(game.id, kind, file)
      await onChanged()
    } catch (error) {
      failed(error, 'Não foi possível enviar a imagem.')
    } finally {
      setBusy(null)
    }
  }

  async function remove (file: ManagedGameFile) {
    setBusy(file.id)
    try {
      await deleteGameFile(game.id, file.id)
      await onChanged()
    } catch (error) {
      failed(error, 'Não foi possível remover a imagem.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <AdminSection title='Imagens' description='Aparecem para os treinadores na lista de jogos e na página do jogo. PNG, JPEG, WebP ou GIF, até 5 MB.'>
      <div className='grid gap-6 sm:grid-cols-[auto_1fr]'>
        <div className='flex flex-col items-start gap-2'>
          <span className='text-sm font-medium'>Ícone</span>
          {icon?.url
            ? <img src={apiUrl(icon.url)} alt='' className='size-24 rounded-xl border object-cover' />
            : <span className='flex size-24 items-center justify-center rounded-xl border bg-muted'><CartridgeIcon className='w-14 text-muted-foreground' /></span>}
          <FilePicker accept={IMAGE_TYPES} label='Trocar' disabled={busy !== null} onFile={(f) => upload('icon', f)} />
        </div>
        <div className='flex flex-col items-start gap-2'>
          <span className='text-sm font-medium'>Capa</span>
          {cover?.url
            ? <img src={apiUrl(cover.url)} alt='' className='aspect-video w-full max-w-md rounded-xl border object-cover' />
            : <span className='flex aspect-video w-full max-w-md items-center justify-center rounded-xl border bg-muted text-sm text-muted-foreground'>Sem capa</span>}
          <FilePicker accept={IMAGE_TYPES} label={cover ? 'Trocar' : 'Enviar capa'} disabled={busy !== null} onFile={(f) => upload('cover', f)} />
        </div>
      </div>

      <div className='flex flex-col gap-2'>
        <span className='text-sm font-medium'>Capturas de tela</span>
        <div className='flex flex-wrap gap-3'>
          {screenshots.map((shot) => (
            <div key={shot.id} className='group relative'>
              <img src={apiUrl(shot.url!)} alt='' className='h-28 rounded-lg border object-cover' />
              <Button
                type='button'
                variant='destructive'
                size='icon'
                aria-label='Remover captura'
                disabled={busy !== null}
                onClick={() => remove(shot)}
                className='absolute right-1 top-1 size-7 opacity-0 transition-opacity group-hover:opacity-100'
              >
                <Trash2 className='size-3.5' />
              </Button>
            </div>
          ))}
        </div>
        <div><FilePicker accept={IMAGE_TYPES} label='Adicionar captura' icon={<ImagePlus className='size-4' />} disabled={busy !== null} onFile={(f) => upload('screenshots', f)} /></div>
      </div>
    </AdminSection>
  )
}
