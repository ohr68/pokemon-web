import { useQuery } from '@tanstack/react-query'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchSystemStatus } from '@/api/pokehub/system.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { AdminOnly } from '../admin-only.tsx'
import { AdminTabs } from '../admin-tabs.tsx'
import { StatusSummary } from './status-summary.tsx'
import { StatusView } from './status-view.tsx'

export function SystemAdmin () {
  return (
    <AdminOnly>
      <SystemAdminPage />
    </AdminOnly>
  )
}

function SystemAdminPage () {
  const status = useQuery({ queryKey: ['pokehub', 'admin', 'system'], queryFn: fetchSystemStatus, refetchInterval: 30_000 })

  return (
    <>
      <Seo title='Admin · Sistema' description='Saúde do sistema e problemas' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <AdminTabs />
        <h1 className='text-3xl font-bold tracking-tight'>Sistema</h1>

        {status.isLoading && <PageLoading />}
        {status.isError && !status.data && (
          <StatusSummary level='error' text={getProblem(status.error)?.detail ?? 'Não foi possível ler o estado do sistema.'} />
        )}
        {status.data && <StatusView status={status.data} />}
      </div>
    </>
  )
}
