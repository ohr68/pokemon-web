import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type PropsWithChildren, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Copy, ExternalLink, ImagePlus, Power, RefreshCw, Send, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { Textarea } from '@/components/ui/textarea.tsx'
import {
  apiUrl,
  deleteGameFile,
  fetchManagedGame,
  fetchWebhookDeliveries,
  rotateWebhookSecret,
  sendTestWebhook,
  setWebhook,
  turnGame,
  updateGame,
  uploadGameFile,
  type ManagedGame,
  type ManagedGameFile
} from '@/api/pokehub/games.ts'
import { readRomInfo } from '@/lib/rom-storage.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { cn } from '@/lib/utils.ts'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { AdminOnly } from './admin-only.tsx'

export function GameAdmin () {
  return (
    <AdminOnly>
      <GameAdminPage />
    </AdminOnly>
  )
}

function useGame () {
  const { gameId = '' } = useParams<{ gameId: string }>()
  const queryClient = useQueryClient()
  const game = useQuery({ queryKey: ['pokehub', 'admin', 'games', gameId], queryFn: () => fetchManagedGame(gameId) })

  // Everything showing games may have changed: the admin list, the games list, the play page.
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pokehub'] })

  return { game, refresh }
}

function failed (error: unknown, fallback: string) {
  toast.error(getProblem(error)?.detail ?? fallback)
}

function GameAdminPage () {
  const { game, refresh } = useGame()

  if (game.isLoading) return <PageLoading />
  if (!game.data) return <p className='text-center text-muted-foreground'>Jogo não encontrado.</p>

  const data = game.data
  const icon = data.files.find((f) => f.kind === 'Icon')

  return (
    <>
      <Seo title={`Admin · ${data.name}`} description='Gerencie o jogo' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <div className='flex flex-wrap items-center gap-4'>
          <Link to='/admin/games' aria-label='Voltar aos jogos' className='text-muted-foreground hover:text-foreground'>
            <ArrowLeft className='size-5' />
          </Link>
          {icon?.url
            ? <img src={apiUrl(icon.url)} alt='' className='size-12 rounded-xl object-cover' />
            : <span className='flex size-12 items-center justify-center rounded-xl bg-muted'><CartridgeIcon className='w-8 text-muted-foreground' /></span>}
          <div className='flex min-w-0 flex-1 flex-col'>
            <h1 className='truncate text-2xl font-bold tracking-tight'>{data.name}</h1>
            <span className='text-sm text-muted-foreground'>{data.slug} · {data.clientId}</span>
          </div>
          {data.isActive && (
            <Button variant='outline' asChild>
              <Link to={`/play/${data.slug}`}><ExternalLink className='size-4' /> Abrir</Link>
            </Button>
          )}
          <PowerButton game={data} onChanged={refresh} />
        </div>

        <DetailsSection game={data} onSaved={refresh} />
        <ImagesSection game={data} onChanged={refresh} />
        <RomSection game={data} onChanged={refresh} />
        <WebhookSection game={data} onChanged={refresh} />
      </div>
    </>
  )
}

function Section ({ title, description, children }: PropsWithChildren<{ title: string, description?: string }>) {
  return (
    <section className='flex flex-col gap-4 rounded-2xl border p-5'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        {description && <p className='text-sm text-muted-foreground'>{description}</p>}
      </div>
      {children}
    </section>
  )
}

function PowerButton ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
  const [isSaving, setIsSaving] = useState(false)

  async function toggle () {
    setIsSaving(true)
    try {
      await turnGame(game.id, !game.isActive)
      toast.success(game.isActive ? 'Jogo desligado: ele saiu da lista e ninguém consegue entrar nele.' : 'Jogo ligado.')
      await onChanged()
    } catch (error) {
      failed(error, 'Não foi possível mudar o jogo.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Button variant={game.isActive ? 'outline' : 'default'} onClick={toggle} disabled={isSaving}>
      <Power className='size-4' /> {game.isActive ? 'Desligar' : 'Ligar'}
    </Button>
  )
}

function DetailsSection ({ game, onSaved }: { game: ManagedGame, onSaved: () => void }) {
  const [name, setName] = useState(game.name)
  const [description, setDescription] = useState(game.description ?? '')
  const [rateLimit, setRateLimit] = useState(game.rateLimitPerMinute)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit (event: FormEvent) {
    event.preventDefault()
    setIsSaving(true)
    try {
      await updateGame(game.id, { name: name.trim(), description: description.trim() || null, rateLimitPerMinute: rateLimit })
      toast.success('Detalhes salvos.')
      await onSaved()
    } catch (error) {
      failed(error, 'Não foi possível salvar.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Section title='Detalhes'>
      <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
        <div className='grid gap-4 sm:grid-cols-[1fr_auto]'>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='name'>Nome</Label>
            <Input id='name' required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='rate-limit'>Limite por jogador</Label>
            <div className='flex items-center gap-2'>
              <Input id='rate-limit' type='number' min={10} max={10000} className='w-28' value={rateLimit} onChange={(e) => setRateLimit(Number(e.target.value))} />
              <span className='text-sm text-muted-foreground'>req/min</span>
            </div>
          </div>
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='description'>Descrição</Label>
          <Textarea id='description' maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div><Button type='submit' disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar'}</Button></div>
      </form>
    </Section>
  )
}

// A hidden file input behind a button.
function FilePicker ({ accept, label, onFile, disabled, icon }: { accept: string, label: string, onFile: (file: File) => void, disabled?: boolean, icon?: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)

  function handleChange (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onFile(file)
  }

  return (
    <>
      <input ref={input} type='file' accept={accept} className='hidden' onChange={handleChange} />
      <Button type='button' variant='outline' size='sm' disabled={disabled} onClick={() => input.current?.click()}>
        {icon ?? <Upload className='size-4' />} {label}
      </Button>
    </>
  )
}

const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

function ImagesSection ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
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
    <Section title='Imagens' description='Aparecem para os treinadores na lista de jogos e na página do jogo. PNG, JPEG, WebP ou GIF, até 5 MB.'>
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
    </Section>
  )
}

function formatSize (bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}

function RomSection ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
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
    <Section title='ROM' description='O jogo que os treinadores jogam no emulador. Fica no PokeHub e só pode ser baixado por quem entrou; cada navegador guarda uma cópia até você enviar outra.'>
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
    </Section>
  )
}

const STATUS_STYLE: Record<string, string> = {
  delivered: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  pending: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  retrying: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  failed: 'bg-red-500/15 text-red-600 dark:text-red-400'
}

const STATUS_LABEL: Record<string, string> = {
  delivered: 'entregue',
  pending: 'na fila',
  retrying: 'tentando de novo',
  failed: 'falhou'
}

function WebhookSection ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
  const [url, setUrl] = useState(game.webhookUrl ?? '')
  const [showSecret, setShowSecret] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => setUrl(game.webhookUrl ?? ''), [game.webhookUrl])

  const deliveries = useQuery({
    queryKey: ['pokehub', 'admin', 'games', game.id, 'webhook'],
    queryFn: () => fetchWebhookDeliveries(game.id),
    refetchInterval: 5000
  })

  async function act (action: () => Promise<void>, success: string, failure: string) {
    setIsSaving(true)
    try {
      await action()
      toast.success(success)
      await onChanged()
    } catch (error) {
      failed(error, failure)
    } finally {
      setIsSaving(false)
    }
  }

  function handleSave (event: FormEvent) {
    event.preventDefault()
    act(() => setWebhook(game.id, url.trim() || null), url.trim() ? 'Webhook salvo.' : 'Webhook removido.', 'Não foi possível salvar o webhook.').catch(() => undefined)
  }

  return (
    <Section
      title='Webhook'
      description='O PokeHub avisa o jogo quando um Pokémon entra ou sai do save dele (pokemon.moved_in, moved_out, delivered, withdrawn, released, left_game). Cada pedido é assinado no cabeçalho PokeHub-Signature (t=…,v1=HMAC-SHA256 de "t.corpo" com o segredo); falhas são tentadas de novo por cerca de uma hora.'
    >
      <form onSubmit={handleSave} className='flex flex-wrap items-end gap-2'>
        <div className='flex min-w-64 flex-1 flex-col gap-1.5'>
          <Label htmlFor='webhook-url'>URL</Label>
          <Input id='webhook-url' type='url' placeholder='https://meu-jogo.exemplo/webhooks/pokehub' value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        <Button type='submit' disabled={isSaving}>Salvar</Button>
      </form>

      {game.webhookSecret && (
        <div className='flex flex-wrap items-center gap-2 text-sm'>
          <span className='text-muted-foreground'>Segredo</span>
          <code className='max-w-full truncate rounded bg-muted px-2 py-1 font-mono text-xs'>
            {showSecret ? game.webhookSecret : '•'.repeat(24)}
          </code>
          <Button type='button' variant='ghost' size='sm' onClick={() => setShowSecret(!showSecret)}>{showSecret ? 'Ocultar' : 'Mostrar'}</Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => navigator.clipboard.writeText(game.webhookSecret!).then(() => toast.success('Segredo copiado.'))}
          >
            <Copy className='size-4' /> Copiar
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={isSaving}
            onClick={() => act(() => rotateWebhookSecret(game.id), 'Novo segredo gerado. Atualize-o no jogo.', 'Não foi possível gerar outro segredo.')}
          >
            <RefreshCw className='size-4' /> Gerar novo
          </Button>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={isSaving}
            onClick={() => act(() => sendTestWebhook(game.id), 'Evento de teste na fila.', 'Não foi possível enviar o teste.')}
          >
            <Send className='size-4' /> Enviar teste
          </Button>
        </div>
      )}

      {(deliveries.data?.length ?? 0) > 0 && (
        <div className='overflow-x-auto'>
          <table className='w-full text-left text-sm'>
            <thead className='text-xs text-muted-foreground'>
              <tr><th className='py-1 pr-4 font-medium'>Evento</th><th className='py-1 pr-4 font-medium'>Situação</th><th className='py-1 pr-4 font-medium'>Tentativas</th><th className='py-1 pr-4 font-medium'>Quando</th><th className='py-1 font-medium'>Último erro</th></tr>
            </thead>
            <tbody className='divide-y'>
              {deliveries.data!.map((d) => (
                <tr key={d.id}>
                  <td className='py-1.5 pr-4 font-mono text-xs'>{d.eventType}</td>
                  <td className='py-1.5 pr-4'><span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_STYLE[d.status])}>{STATUS_LABEL[d.status]}</span></td>
                  <td className='py-1.5 pr-4 tabular-nums'>{d.attempts}</td>
                  <td className='whitespace-nowrap py-1.5 pr-4 text-muted-foreground'>{new Date(d.createdOnUtc).toLocaleString()}</td>
                  <td className='max-w-64 truncate py-1.5 text-muted-foreground'>{d.lastError ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  )
}
