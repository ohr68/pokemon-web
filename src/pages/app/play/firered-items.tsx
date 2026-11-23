import { useState, type RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Backpack, CheckCircle2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { fetchAwaitingItems, markItemsDelivered, type AwaitingItem } from '@/api/pokehub/economy.ts'
import { addItemsToBag } from '@/lib/gen3/bag.ts'
import { backUpSave } from '@/lib/gen3/firered-sync.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { itemSprite } from '@/lib/sprites.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { saveBackupsQueryKey } from './save-backups.tsx'

export const awaitingItemsKey = ['pokehub', 'me', 'items']

export interface FireRedItemsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

interface Receipt {
  added: AwaitingItem[]
  notAdded: Array<{ item: AwaitingItem, reason: string }>
}

// Items bought in the shop go into the game's bag. Like a Pokémon delivery, it changes the save
// and restarts the game from it, with a backup on PokeHub before and after.
export function FireRedItems ({ emulator }: FireRedItemsProps) {
  const queryClient = useQueryClient()
  const awaiting = useQuery({ queryKey: awaitingItemsKey, queryFn: fetchAwaitingItems })
  const [isWorking, setIsWorking] = useState(false)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const items = awaiting.data ?? []

  async function handleDeliver () {
    if (!emulator.current) return

    // Started right away, inside the click, so the browser allows the game's sound.
    const started = emulator.current.start()
    setIsWorking(true)
    const release = await waitForSave()

    try {
      await started
      const save = await emulator.current.getSave()
      readGen3Save(save)
      await backUpSave(save)

      const result = addItemsToBag(save, items)

      if (result.added.length > 0) {
        // The game first: if recording it fails, the item is still listed rather than lost.
        await emulator.current.restoreSave(result.save)
        await backUpSave(result.save)
        await markItemsDelivered(result.added.map((item) => item.id))
        toast.success('Itens na mochila. O jogo reiniciou.')
      }

      setReceipt({ added: result.added, notAdded: result.notAdded })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível entregar os itens.'))
    } finally {
      release()
      setIsWorking(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: awaitingItemsKey }),
        queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey })
      ])
    }
  }

  if (items.length === 0 && !receipt) {
    return (
      <p className='text-sm text-muted-foreground'>
        Nenhuma compra aguardando. Itens comprados na <Link to='/shop' className='underline underline-offset-4'>Loja</Link> aparecem aqui.
      </p>
    )
  }

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='flex items-center gap-2 text-sm'>
          <Backpack className='size-4' />
          <span><strong>{items.length}</strong> {items.length === 1 ? 'compra aguardando' : 'compras aguardando'} para entrar na mochila</span>
        </span>
        <Button size='sm' disabled={isWorking || items.length === 0} onClick={handleDeliver}>
          {isWorking ? 'Entregando...' : 'Colocar na mochila'}
        </Button>
      </div>

      {items.length > 0 && (
        <ul className='flex flex-wrap gap-2'>
          {items.map((item) => (
            <li key={item.id} className='flex items-center gap-1.5 rounded-full border py-0.5 pl-1 pr-3 text-xs'>
              <img src={itemSprite(item.itemName)} alt='' className='size-6' style={{ imageRendering: 'pixelated' }} />
              {item.itemName} × {item.quantity}
            </li>
          ))}
        </ul>
      )}

      {receipt && (
        <div className='flex flex-col gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm'>
          <div className='flex items-start justify-between gap-2'>
            <span className='flex items-center gap-2 font-medium'>
              <CheckCircle2 className='size-4 shrink-0 text-emerald-500' /> Mochila atualizada
            </span>
            <button type='button' aria-label='Fechar' onClick={() => setReceipt(null)} className='text-muted-foreground hover:text-foreground'>
              <X className='size-4' />
            </button>
          </div>
          {receipt.added.map((item) => (
            <p key={item.id}>
              <strong>{item.itemName}</strong> × {item.quantity}: bolso {item.pocket === 'balls' ? 'Poké Balls' : 'Itens'}
            </p>
          ))}
          {receipt.notAdded.map(({ item, reason }) => (
            <p key={item.id} className='text-amber-600 dark:text-amber-400'>{item.itemName}: {reason}. Continua aguardando.</p>
          ))}
          {receipt.added.length > 0 && (
            <p className='text-xs text-muted-foreground'>Escolha Continuar e abra a mochila. Não carregue um estado rápido antigo, ou os itens somem.</p>
          )}
        </div>
      )}
    </div>
  )
}
