import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { buyItemOffer, type ItemOffer } from '@/api/pokehub/economy.ts'
import type { Game } from '@/api/pokehub/games.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { itemSprite } from '@/lib/sprites.ts'
import { shortGameName } from '@/lib/game-names.ts'

export interface ShopItemCardProps {
  offer: ItemOffer
  balance: number
  // The games whose bag can take the item.
  games: Game[]
}

export function ShopItemCard ({ offer, balance, games }: ShopItemCardProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [gameId, setGameId] = useState<string | null>(null)
  const canAfford = balance >= offer.price
  const game = games.find((g) => g.id === gameId) ?? games[0]

  async function handleBuy () {
    if (!game) return

    setIsBuying(true)
    try {
      const result = await buyItemOffer(offer.id, game.id)
      toast.success(`${offer.itemName} comprado para o ${shortGameName(game.name)}! Saldo: ${result.balance} moedas.`, {
        action: { label: 'Entregar', onClick: () => navigate(`/play/${game.slug}`) }
      })
      setConfirming(false)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível comprar.')
    } finally {
      setIsBuying(false)
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    }
  }

  return (
    <div className='flex flex-col gap-3 rounded-2xl border bg-card p-4'>
      <div className='flex items-center gap-3'>
        <img src={itemSprite(offer.itemName)} alt='' loading='lazy' className='size-12 shrink-0' style={{ imageRendering: 'pixelated' }} />
        <div className='flex min-w-0 flex-col'>
          <span className='truncate font-semibold'>{offer.itemName}</span>
          <span className='text-sm text-muted-foreground'>
            × {offer.quantity}{offer.stock !== null && ` · ${offer.stock} ${offer.stock === 1 ? 'restante' : 'restantes'}`}
          </span>
        </div>
      </div>
      <CoinAmount amount={offer.price} className='text-lg' />
      {confirming && game && (
        // Bought for one game: only that game's page puts it in the bag.
        <label className='flex flex-col gap-1 text-sm'>
          <span className='text-muted-foreground'>Para a mochila do</span>
          {games.length > 1
            ? (
              <select
                value={game.id}
                onChange={(e) => setGameId(e.target.value)}
                disabled={isBuying}
                className='h-9 w-full rounded-md border border-input bg-background px-2 text-sm'
              >
                {games.map((g) => <option key={g.id} value={g.id}>{shortGameName(g.name)}</option>)}
              </select>
              )
            : <strong>{shortGameName(game.name)}</strong>}
        </label>
      )}
      {confirming
        ? (
          <div className='mt-auto flex gap-2'>
            <Button className='flex-1' disabled={isBuying || !game} onClick={handleBuy}>{isBuying ? 'Comprando...' : 'Confirmar'}</Button>
            <Button variant='outline' disabled={isBuying} onClick={() => setConfirming(false)}>Cancelar</Button>
          </div>
          )
        : (
          <Button className='mt-auto' disabled={!canAfford || games.length === 0} onClick={() => setConfirming(true)}>
            {!canAfford ? 'Moedas insuficientes' : games.length === 0 ? 'Nenhum jogo recebe itens' : 'Comprar'}
          </Button>
          )}
    </div>
  )
}
