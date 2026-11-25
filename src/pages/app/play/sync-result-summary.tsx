import { Link } from 'react-router-dom'
import type { SyncResult } from '@/lib/gen3/save-sync.ts'

// What the last sync found in the save. A save synced from one of its backups says nothing about
// backing up.
export function SyncResultSummary ({ result, isFromBackup = false }: { result: SyncResult, isFromBackup?: boolean }) {
  return (
    <p className='text-sm'>
      {!isFromBackup && <>{result.backup.isNew ? 'Backup novo feito.' : 'Save igual ao último backup.'}{' '}</>}
      {result.badges !== null && <><strong>{result.badges}</strong>/8 insígnias.{' '}</>}
      <strong>{result.found}</strong> Pokémon encontrados: <strong>{result.added}</strong> novos no PokeHub,{' '}
      {result.alreadySynced} já estavam lá{result.skipped > 0 ? `, ${result.skipped} ignorados (ovos ou ilegíveis)` : ''}.{' '}
      {result.fromOtherGame > 0 && `${result.fromOtherGame} foram capturados em outro jogo e não contam aqui. `}
      <Link to='/my-pokemon' className='underline underline-offset-4'>Ver em Meus Pokémons</Link>
      {!result.detailsSynced && <span className='block text-xs text-amber-600 dark:text-amber-400'>Os dados de batalha e as estatísticas não foram atualizados desta vez.</span>}
    </p>
  )
}
