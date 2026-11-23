import type { TrophyTab } from '@/lib/trophy-groups.ts'
import { TrophyCard } from './trophy-card.tsx'

export function TrophyTabPanel ({ tab }: { tab: TrophyTab }) {
  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-center gap-3'>
        <div
          role='progressbar'
          aria-label={`Troféus em ${tab.label}`}
          aria-valuemin={0}
          aria-valuemax={tab.total}
          aria-valuenow={tab.earned}
          className='h-2 flex-1 overflow-hidden rounded-full bg-muted'
        >
          <div className='h-full rounded-full bg-primary transition-[width]' style={{ width: `${(tab.earned / tab.total) * 100}%` }} />
        </div>
        <span className='shrink-0 text-sm tabular-nums text-muted-foreground'>{tab.earned} de {tab.total}</span>
      </div>

      {tab.sections.map((section) => (
        <section key={section.key} className='flex flex-col gap-3'>
          {tab.sections.length > 1 && (
            <h3 className='text-sm font-semibold text-muted-foreground'>{section.title}</h3>
          )}

          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {section.trophies.map((trophy) => <TrophyCard key={trophy.code} trophy={trophy} />)}
          </div>
        </section>
      ))}
    </div>
  )
}
