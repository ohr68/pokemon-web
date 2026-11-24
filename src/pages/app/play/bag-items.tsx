import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Backpack, CheckCircle2, X } from 'lucide-react'
import { fetchAwaitingItems, type AwaitingItem } from '@/api/pokehub/economy.ts'
import type { BagResult } from '@/lib/gen3/bag.ts'
import { itemSprite } from '@/lib/sprites.ts'
import { useGameConnection } from './game-connection-context.ts'
import { awaitingItemsKey } from './save-query-keys.ts'

export interface BagItemsProps {
  // What the last delivery did; the save panel applies Pokémon and items together.
  receipt: BagResult<AwaitingItem> | null
  onCloseReceipt: () => void
}

// Items bought in the shop, waiting to go into the game's bag.
export function BagItems ({ receipt, onCloseReceipt }: BagItemsProps) {
  const game = useGameConnection()
  const awaiting = useQuery({ queryKey: awaitingItemsKey(game), queryFn: () => fetchAwaitingItems(game.id) })
  const items = awaiting.data ?? []

  if (items.length === 0 && !receipt) {
    return (
      <p className='text-sm text-muted-foreground'>
        Nenhuma compra aguardando. Itens comprados na <Link to='/shop' className='underline underline-offset-4'>Loja</Link> aparecem aqui.
      </p>
    )
  }

  return (
    <div className='flex flex-col gap-3'>
      <span className='flex items-center gap-2 text-sm'>
        <Backpack className='size-4' />
        <span><strong>{items.length}</strong> {items.length === 1 ? 'compra aguardando' : 'compras aguardando'} para entrar na mochila</span>
      </span>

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
            <button type='button' aria-label='Fechar' onClick={onCloseReceipt} className='text-muted-foreground hover:text-foreground'>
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
