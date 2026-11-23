export function StatusDetail ({ title, when, text }: { title: string, when: string, text: string }) {
  return (
    <div className='flex flex-col gap-1 px-5 py-3 text-sm'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <span className='font-medium'>{title}</span>
        <span className='text-xs text-muted-foreground'>{new Date(when).toLocaleString()}</span>
      </div>
      <p className='break-words font-mono text-xs text-muted-foreground'>{text}</p>
    </div>
  )
}
