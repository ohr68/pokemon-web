import type { ReactNode, RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAwaitingItems } from '@/api/pokehub/economy.ts'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'
import { listBackups } from '@/lib/gen3/firered-sync.ts'
import { getAwaitingDelivery } from '@/lib/gen3/firered-transfer.ts'
import { awaitingItemsKey, FireRedItems } from './firered-items.tsx'
import { deliveriesQueryKey, FireRedTransfer } from './firered-transfer.tsx'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { SaveBackups, saveBackupsQueryKey } from './save-backups.tsx'
import { SaveImportExport } from './save-import-export.tsx'

export interface SaveToolsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// Everything that moves data in or out of the save, one tab each. Tabs stay mounted while
// hidden, so a half-picked PC box, a receipt or a confirmation is still there on return.
export function SaveTools ({ emulator }: SaveToolsProps) {
  const queryClient = useQueryClient()
  const deliveries = useQuery({ queryKey: deliveriesQueryKey, queryFn: getAwaitingDelivery })
  const items = useQuery({ queryKey: awaitingItemsKey, queryFn: fetchAwaitingItems })
  const backups = useQuery({ queryKey: saveBackupsQueryKey, queryFn: listBackups })

  // A backup may have been added from another tab or device.
  function handleTabChange (tab: string) {
    if (tab === 'backups') queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey }).catch(() => undefined)
  }

  return (
    <Tabs defaultValue='pokemon' onValueChange={handleTabChange}>
      <TabsList className='gap-3 overflow-x-auto whitespace-nowrap sm:gap-6'>
        <TabsTrigger value='pokemon'>Pokémon<Count value={deliveries.data?.length} highlight /></TabsTrigger>
        <TabsTrigger value='items'>Mochila<Count value={items.data?.length} highlight /></TabsTrigger>
        <TabsTrigger value='backups'>Backups<Count value={backups.data?.length} /></TabsTrigger>
        <TabsTrigger value='devices'>Aparelhos</TabsTrigger>
      </TabsList>

      <Panel value='pokemon'><FireRedTransfer emulator={emulator} /></Panel>
      <Panel value='items'><FireRedItems emulator={emulator} /></Panel>
      <Panel value='backups'><SaveBackups emulator={emulator} /></Panel>
      <Panel value='devices'><SaveImportExport emulator={emulator} /></Panel>
    </Tabs>
  )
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
