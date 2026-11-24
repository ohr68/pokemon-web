import type { RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAwaitingItems } from '@/api/pokehub/economy.ts'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'
import { getAwaitingDelivery } from '@/lib/gen3/box-transfer.ts'
import { listBackups } from '@/lib/gen3/save-sync.ts'
import { BagItems } from './bag-items.tsx'
import { useGameConnection } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { useLastSave } from './last-save.ts'
import { PendingBanner } from './pending-banner.tsx'
import { PokemonTransfer } from './pokemon-transfer.tsx'
import { SaveBackups } from './save-backups.tsx'
import { SaveImportExport } from './save-import-export.tsx'
import { awaitingItemsKey, deliveriesQueryKey, saveBackupsQueryKey } from './save-query-keys.ts'
import { SaveTabCount } from './save-tab-count.tsx'
import { SaveTabPanel } from './save-tab-panel.tsx'
import { useApplyPending } from './use-apply-pending.ts'
import { takesShopItems, transfersPokemonOf } from '@/lib/gen3/save-games.ts'

export interface SaveToolsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  isRunning: boolean
  isElsewhere: boolean
}

// Everything that moves data in or out of the save, one tab each. Tabs stay mounted while
// hidden, so a half-picked PC box, a receipt or a confirmation is still there on return.
export function SaveTools ({ emulator, isRunning, isElsewhere }: SaveToolsProps) {
  const queryClient = useQueryClient()
  const game = useGameConnection()
  const deliveries = useQuery({ queryKey: deliveriesQueryKey(game), queryFn: () => getAwaitingDelivery(game) })
  // What PokeHub may change in this game's save: Pokémon moving in and out, and shop items.
  const transfers = transfersPokemonOf(game.slug)
  const hasBag = takesShopItems(game.slug)
  const items = useQuery({ queryKey: awaitingItemsKey(game), queryFn: () => fetchAwaitingItems(game.id), enabled: hasBag })
  const backups = useQuery({ queryKey: saveBackupsQueryKey(game), queryFn: () => listBackups(game) })
  const warning = useLastSave(emulator, isRunning)
  const { applied, setApplied, isApplying, apply } = useApplyPending(emulator, isRunning)

  // A backup may have been added from another tab or device.
  function handleTabChange (tab: string) {
    if (tab === 'backups') queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) }).catch(() => undefined)
  }

  const pokemonCount = deliveries.data?.length ?? 0
  const itemCount = hasBag ? items.data?.length ?? 0 : 0

  return (
    <div className='flex flex-col gap-4'>
      {transfers && pokemonCount + itemCount > 0 && (
        <PendingBanner
          pokemonCount={pokemonCount}
          itemCount={itemCount}
          isRunning={isRunning}
          isElsewhere={isElsewhere}
          isApplying={isApplying}
          warning={warning}
          onApply={() => { apply().catch(() => undefined) }}
        />
      )}

      <Tabs defaultValue='pokemon' onValueChange={handleTabChange}>
        <TabsList className='gap-3 sm:gap-6'>
          <TabsTrigger value='pokemon'>Pokémon<SaveTabCount value={pokemonCount} highlight /></TabsTrigger>
          {hasBag && <TabsTrigger value='items'>Mochila<SaveTabCount value={itemCount} highlight /></TabsTrigger>}
          <TabsTrigger value='backups'>Backups<SaveTabCount value={backups.data?.length} /></TabsTrigger>
          <TabsTrigger value='devices'>Aparelhos</TabsTrigger>
        </TabsList>

        <SaveTabPanel value='pokemon'>
          {transfers
            ? (
              <PokemonTransfer
                emulator={emulator}
                warning={warning}
                delivery={applied?.delivery ?? null}
                onCloseDelivery={() => setApplied((current) => current && { ...current, delivery: null })}
              />
              )
            : (
              <p className='text-sm text-muted-foreground'>
                Por enquanto o PokeHub só lê este save: as capturas, insígnias e estatísticas sincronizam, mas nenhum
                Pokémon entra ou sai do jogo ainda.{pokemonCount > 0 && ` ${pokemonCount} Pokémon esperam até lá.`}
              </p>
              )}
        </SaveTabPanel>
        {hasBag && (
          <SaveTabPanel value='items'>
            <BagItems
              receipt={applied?.items ?? null}
              onCloseReceipt={() => setApplied((current) => current && { ...current, items: null })}
            />
          </SaveTabPanel>
        )}
        <SaveTabPanel value='backups'><SaveBackups emulator={emulator} /></SaveTabPanel>
        <SaveTabPanel value='devices'><SaveImportExport emulator={emulator} /></SaveTabPanel>
      </Tabs>
    </div>
  )
}
