import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight } from 'lucide-react'
import { toast } from 'sonner'
import type { Trade, TradeStatus } from '@/@types/pokehub.ts'
import { answerTrade } from '@/api/pokehub/trades.ts'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { Button } from '@/components/ui/button.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'
import { cn } from '@/lib/utils.ts'

const statusStyles: Record<TradeStatus, string> = {
  Pending: 'bg-sky-600',
  Completed: 'bg-emerald-600',
  Rejected: 'bg-slate-600',
  Cancelled: 'bg-slate-600',
  Expired: 'bg-slate-600',
  Failed: 'bg-red-600'
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export interface TradeCardProps {
  trade: Trade
}

export function TradeCard ({ trade }: TradeCardProps) {
  const queryClient = useQueryClient()

  // Always from the signed-in trainer's side: what they give and what they get.
  const isOutgoing = trade.direction === 'Outgoing'
  const give = isOutgoing ? trade.offered : trade.requested
  const get = isOutgoing ? trade.requested : trade.offered
  const isPending = trade.status === 'Pending'

  const answer = useMutation({
    mutationFn: answerTrade,
    onSuccess: async (_, { action }) => {
      const messages = {
        accept: 'Trade complete! Check your new Pokémon.',
        reject: 'Offer rejected.',
        cancel: 'Offer cancelled.'
      }
      toast.success(messages[action])
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    },
    onError: async (error) => {
      toast.error(getProblem(error)?.detail ?? 'Something went wrong with this trade.')
      // The trade may have changed (expired, failed): show its current state.
      await queryClient.invalidateQueries({ queryKey: ['pokehub', 'trades'] })
    }
  })

  return (
    <div className='flex flex-col gap-3 rounded-xl border bg-card p-4'>
      <div className='flex items-center justify-between gap-2'>
        <span className='truncate text-sm'>
          {isOutgoing ? 'To ' : 'From '}
          <span className='font-semibold'>{trade.otherTrainerName}</span>
        </span>
        <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold text-white', statusStyles[trade.status])}>
          {trade.status}
        </span>
      </div>

      <div className='grid grid-cols-[1fr_auto_1fr] items-center gap-2'>
        <div className='flex flex-col items-center gap-1'>
          <span className='text-xs uppercase tracking-wide text-muted-foreground'>You give</span>
          <PokemonMini {...give} />
        </div>
        <ArrowLeftRight className='size-5 text-muted-foreground' />
        <div className='flex flex-col items-center gap-1'>
          <span className='text-xs uppercase tracking-wide text-muted-foreground'>You get</span>
          <PokemonMini {...get} />
        </div>
      </div>

      <p className='text-xs text-muted-foreground'>
        {isPending
          ? `Waiting for an answer until ${dateFormat.format(new Date(trade.expiresOnUtc))}`
          : trade.resolvedOnUtc
            ? `${trade.status} on ${dateFormat.format(new Date(trade.resolvedOnUtc))}`
            : `Proposed on ${dateFormat.format(new Date(trade.createdOnUtc))}`}
      </p>

      {trade.failureReason && <p className='text-xs text-destructive'>{trade.failureReason}</p>}

      {isPending && !isOutgoing && (
        <div className='flex gap-2'>
          <Button
            className='flex-1'
            disabled={answer.isPending}
            onClick={() => answer.mutate({ tradeId: trade.id, action: 'accept' })}
          >
            Accept
          </Button>
          <Button
            variant='outline'
            disabled={answer.isPending}
            onClick={() => answer.mutate({ tradeId: trade.id, action: 'reject' })}
          >
            Reject
          </Button>
        </div>
      )}

      {isPending && isOutgoing && (
        <Button
          variant='outline'
          disabled={answer.isPending}
          onClick={() => answer.mutate({ tradeId: trade.id, action: 'cancel' })}
        >
          Cancel offer
        </Button>
      )}
    </div>
  )
}
