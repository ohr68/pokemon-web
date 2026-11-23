import { type PropsWithChildren } from 'react'

export function AdminSection ({ title, description, children }: PropsWithChildren<{ title: string, description?: string }>) {
  return (
    <section className='flex flex-col gap-4 rounded-2xl border p-5'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        {description && <p className='text-sm text-muted-foreground'>{description}</p>}
      </div>
      {children}
    </section>
  )
}
