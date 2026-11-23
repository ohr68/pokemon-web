import { useQuery } from '@tanstack/react-query'
import { fetchMyTrophies } from '@/api/pokehub/progression.ts'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'
import { countEarned, groupTrophies } from '@/lib/trophy-groups.ts'
import { TrophyTabPanel } from './trophy-tab-panel.tsx'

export function TrophyShelf () {
  const { data } = useQuery({ queryKey: ['pokehub', 'me', 'trophies'], queryFn: fetchMyTrophies, refetchInterval: 30_000 })

  if (!data) return null

  const tabs = groupTrophies(data)

  if (tabs.length === 0) return null

  return (
    <section className='flex flex-col gap-4'>
      <div className='flex items-baseline justify-between'>
        <h2 className='text-xl font-semibold'>Troféus</h2>
        <span className='text-sm text-muted-foreground'>{countEarned(data)} de {data.length}</span>
      </div>

      <Tabs defaultValue={tabs[0].key}>
        {/* New games add tabs, so the row scrolls on narrow screens instead of wrapping. */}
        <TabsList className='overflow-x-auto overflow-y-hidden pb-px [scrollbar-width:none]'>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.key} value={tab.key} className='shrink-0 whitespace-nowrap'>
              {tab.label} <span className='ml-1 text-xs tabular-nums opacity-70'>{tab.earned}/{tab.total}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab.key} value={tab.key}>
            <TrophyTabPanel tab={tab} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  )
}
