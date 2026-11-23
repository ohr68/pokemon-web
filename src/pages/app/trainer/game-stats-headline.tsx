export function Headline ({ label, value }: { label: string, value: string }) {
  return (
    <div className='flex min-w-0 flex-col rounded-lg bg-muted/50 p-3'>
      <span className='text-xs text-muted-foreground'>{label}</span>
      <span className='text-base font-bold tabular-nums [overflow-wrap:anywhere] sm:text-lg'>{value}</span>
    </div>
  )
}
