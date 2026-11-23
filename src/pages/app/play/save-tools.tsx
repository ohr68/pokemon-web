import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { PackageOpen } from 'lucide-react'
import { toast } from 'sonner'
import { fetchAwaitingItems } from '@/api/pokehub/economy.ts'
import { Button } from '@/components/ui/button.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'
import { listBackups } from '@/lib/gen3/firered-sync.ts'
import { getAwaitingDelivery } from '@/lib/gen3/firered-transfer.ts'
import { isSaveBusy, waitForSave } from '@/lib/gen3/save-lock.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { applyPending, type AppliedPending } from './apply-pending.ts'
import { awaitingItemsKey, FireRedItems } from './firered-items.tsx'
import { deliveriesQueryKey, FireRedTransfer } from './firered-transfer.tsx'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { useLastSave } from './last-save.ts'
import { RestartWarning } from './restart-warning.tsx'
import { SaveBackups, saveBackupsQueryKey } from './save-backups.tsx'
import { SaveImportExport } from './save-import-export.tsx'

// Applying at the title screen costs nothing. Later than this the player may be playing.
const ON_OPEN_WINDOW_MS = 10_000

export interface SaveToolsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  isRunning: boolean
  isElsewhere: boolean
}

// Everything that moves data in or out of the save, one tab each. Tabs stay mounted while
// hidden, so a half-picked PC box, a receipt or a confirmation is still there on return.
export function SaveTools ({ emulator, isRunning, isElsewhere }: SaveToolsProps) {
  const queryClient = useQueryClient()
  const deliveries = useQuery({ queryKey: deliveriesQueryKey, queryFn: getAwaitingDelivery })
  const items = useQuery({ queryKey: awaitingItemsKey, queryFn: fetchAwaitingItems })
  const backups = useQuery({ queryKey: saveBackupsQueryKey, queryFn: listBackups })
  const [applied, setApplied] = useState<AppliedPending | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const warning = useLastSave(emulator, isRunning)
  // Only a game that starts while this panel is here is at its title screen.
  const wasRunning = useRef(isRunning)

  const apply = useCallback(async (deadline?: number) => {
    const game = emulator.current
    if (!game) return

    setIsApplying(true)
    const release = await waitForSave()

    try {
      const result = await applyPending(game, deadline)

      if (result.delivery || result.items) setApplied(result)
      if (result.restarted) toast.success(describeApplied(result))
      if (!result.backedUp) toast.warning('A entrega deu certo, mas o backup do save novo falhou. Ele vai no próximo sync.')
    } catch (error) {
      // A game with no save yet has nowhere to put them: they keep waiting, without an error.
      const message = getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível aplicar.')
      if (deadline === undefined || !/no save|No valid save/i.test(message)) toast.error(message)
    } finally {
      release()
      setIsApplying(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: awaitingItemsKey }),
        queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['pokehub'] })
      ])
    }
  }, [emulator, queryClient])

  useEffect(() => {
    const justStarted = isRunning && !wasRunning.current
    wasRunning.current = isRunning

    // Something the player asked for (a restore, a sync) started the game: that goes first.
    if (!justStarted || isSaveBusy()) return

    apply(Date.now() + ON_OPEN_WINDOW_MS).catch(() => undefined)
  }, [isRunning, apply])

  // A backup may have been added from another tab or device.
  function handleTabChange (tab: string) {
    if (tab === 'backups') queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey }).catch(() => undefined)
  }

  const pokemonCount = deliveries.data?.length ?? 0
  const itemCount = items.data?.length ?? 0

  return (
    <div className='flex flex-col gap-4'>
      {pokemonCount + itemCount > 0 && (
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-500/40 bg-sky-500/5 p-3'>
          <div className='flex min-w-48 flex-1 items-start gap-2 text-sm'>
            <PackageOpen className='mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400' />
            <div className='flex flex-col gap-0.5'>
              <p><strong>{describeWaiting(pokemonCount, itemCount)}</strong> para entrar no jogo.</p>
              {isRunning
                ? warning && <RestartWarning {...warning} />
                : <p className='text-xs text-muted-foreground'>{isElsewhere ? 'Aplique na aba onde o jogo está aberto.' : 'Entram sozinhos quando você iniciar o jogo.'}</p>}
            </div>
          </div>

          {isRunning && (
            <Button size='sm' disabled={isApplying} onClick={() => { apply().catch(() => undefined) }}>
              {isApplying ? 'Aplicando...' : 'Aplicar e reiniciar'}
            </Button>
          )}
        </div>
      )}

      <Tabs defaultValue='pokemon' onValueChange={handleTabChange}>
        <TabsList className='gap-3 overflow-x-auto whitespace-nowrap sm:gap-6'>
          <TabsTrigger value='pokemon'>Pokémon<Count value={pokemonCount} highlight /></TabsTrigger>
          <TabsTrigger value='items'>Mochila<Count value={itemCount} highlight /></TabsTrigger>
          <TabsTrigger value='backups'>Backups<Count value={backups.data?.length} /></TabsTrigger>
          <TabsTrigger value='devices'>Aparelhos</TabsTrigger>
        </TabsList>

        <Panel value='pokemon'>
          <FireRedTransfer
            emulator={emulator}
            warning={warning}
            delivery={applied?.delivery ?? null}
            onCloseDelivery={() => setApplied((current) => current && { ...current, delivery: null })}
          />
        </Panel>
        <Panel value='items'>
          <FireRedItems
            receipt={applied?.items ?? null}
            onCloseReceipt={() => setApplied((current) => current && { ...current, items: null })}
          />
        </Panel>
        <Panel value='backups'><SaveBackups emulator={emulator} /></Panel>
        <Panel value='devices'><SaveImportExport emulator={emulator} /></Panel>
      </Tabs>
    </div>
  )
}

function describeWaiting (pokemon: number, items: number) {
  const parts = [
    pokemon > 0 ? `${pokemon} Pokémon` : '',
    items > 0 ? `${items} ${items === 1 ? 'compra' : 'compras'}` : ''
  ]

  return `${parts.filter(Boolean).join(' e ')} aguardando`
}

function describeApplied ({ delivery, items }: AppliedPending) {
  const pokemon = delivery?.delivered.length ?? 0
  const bag = items?.added.length ?? 0
  const parts = [
    pokemon > 0 ? `${pokemon} Pokémon no PC` : '',
    bag > 0 ? `${bag} ${bag === 1 ? 'compra' : 'compras'} na mochila` : ''
  ]

  return `${parts.filter(Boolean).join(' e ')}. O jogo reiniciou.`
}

function Panel ({ value, children }: { value: string, children: ReactNode }) {
  return <TabsContent value={value} forceMount className='data-[state=inactive]:hidden'>{children}</TabsContent>
}

// Something waiting to enter the game stands out; a plain total doesn't.
function Count ({ value, highlight = false }: { value?: number, highlight?: boolean }) {
  if (!value) return null

  return (
    <span className={highlight
      ? 'ml-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[0.65rem] font-bold leading-none text-primary-foreground'
      : 'ml-1.5 text-xs text-muted-foreground'}
    >
      {value}
    </span>
  )
}
