import type { PropsWithChildren } from 'react'

export function StatusCard ({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <section className='flex flex-col rounded-2xl border bg-card'>
      <h2 className='border-b px-5 py-3 font-semibold'>{title}</h2>
      <div className='flex flex-col divide-y'>{children}</div>
    </section>
  )
}
