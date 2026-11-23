export function BattleFact ({ label, value }: { label: string, value: string }) {
  return (
    <div className='flex justify-between gap-2'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='font-medium'>{value}</dd>
    </div>
  )
}
