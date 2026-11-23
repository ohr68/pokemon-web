export function Headline ({ label, value }: { label: string, value: string }) {
  return (
    <div className='flex flex-col rounded-lg bg-muted/50 p-3'>
      <span className='text-xs text-muted-foreground'>{label}</span>
      <span className='text-lg font-bold tabular-nums'>{value}</span>
    </div>
  )
}
