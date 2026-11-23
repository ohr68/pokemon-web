import { useEffect, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Copy, RefreshCw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { fetchWebhookDeliveries, rotateWebhookSecret, sendTestWebhook, setWebhook, type ManagedGame } from '@/api/pokehub/games.ts'
import { cn } from '@/lib/utils.ts'
import { AdminSection } from './admin-section.tsx'
import { failed } from './use-game.ts'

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

export function GameWebhookSection ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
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
    <AdminSection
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
    </AdminSection>
  )
}
