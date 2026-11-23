import { type ReactNode } from 'react'
import { TabsContent } from '@/components/ui/tabs.tsx'

export function SaveTabPanel ({ value, children }: { value: string, children: ReactNode }) {
  return <TabsContent value={value} forceMount className='data-[state=inactive]:hidden'>{children}</TabsContent>
}
