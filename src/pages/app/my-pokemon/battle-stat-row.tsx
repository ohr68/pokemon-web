import { STATS } from './battle-details.tsx'

export function BattleStatRow ({ label, values }: { label: string, values: number[] }) {
  return (
    <tr>
      <th className='pr-2 text-left text-xs font-medium text-muted-foreground'>{label}</th>
      {values.map((value, index) => <td key={STATS[index]} className='px-1 py-0.5'>{value}</td>)}
    </tr>
  )
}
