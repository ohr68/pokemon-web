import type { PropsWithChildren } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchSystemStatus, type SystemStatus } from '@/api/pokehub/system.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { cn } from '@/lib/utils.ts'
import { AdminOnly } from './admin-only.tsx'
import { AdminTabs } from './admin-tabs.tsx'

// The daily backup is late after this long.
const DATABASE_BACKUP_MAX_HOURS = 48

const SERVICE_NAMES: Record<string, string> = {
  npgsql: 'Banco de dados',
  redis: 'Redis',
  KeyCloak: 'Keycloak',
  'masstransit-bus': 'Mensageria'
}

type Level = 'ok' | 'warning' | 'error'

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
          <Summary level='error' text={getProblem(status.error)?.detail ?? 'Não foi possível ler o estado do sistema.'} />
        )}
        {status.data && <StatusView status={status.data} />}
      </div>
    </>
  )
}

function StatusView ({ status }: { status: SystemStatus }) {
  const databaseBackup = backupLevel(status.backups.databaseUtc)
  const failed = status.modules.reduce((sum, m) => sum + m.failed, 0)
  const stuck = status.modules.reduce((sum, m) => sum + m.stuck, 0)
  const servicesDown = status.services.filter((s) => s.status !== 'Healthy').length

  const problems = [
    servicesDown > 0 && `${servicesDown} ${servicesDown === 1 ? 'serviço com problema' : 'serviços com problema'}`,
    databaseBackup !== 'ok' && 'backup do banco atrasado',
    stuck > 0 && `${stuck} ${stuck === 1 ? 'mensagem parada' : 'mensagens paradas'}`,
    failed > 0 && `${failed} ${failed === 1 ? 'mensagem com falha' : 'mensagens com falha'}`,
    status.webhooksGivenUp.length > 0 && `${status.webhooksGivenUp.length} webhook(s) sem entrega`
  ].filter((problem): problem is string => Boolean(problem))

  const level: Level = servicesDown > 0 || stuck > 0 ? 'error' : problems.length > 0 ? 'warning' : 'ok'

  return (
    <>
      <Summary level={level} text={problems.length > 0 ? `Precisa de atenção: ${problems.join(', ')}.` : 'Tudo certo.'} />

      <div className='grid gap-6 md:grid-cols-2'>
        <Card title='Serviços'>
          {status.services.map((service) => (
            <Row key={service.name} label={SERVICE_NAMES[service.name] ?? service.name} level={service.status === 'Healthy' ? 'ok' : service.status === 'Degraded' ? 'warning' : 'error'}>
              {service.status === 'Healthy' ? 'Funcionando' : service.status === 'Degraded' ? 'Instável' : 'Fora do ar'}
            </Row>
          ))}
        </Card>

        <Card title='Backups'>
          <Row label='Banco de dados (diário)' level={databaseBackup}>{age(status.backups.databaseUtc)}</Row>
          <Row label='Keycloak (manual)' level={status.backups.identityUtc ? 'ok' : 'warning'}>{age(status.backups.identityUtc)}</Row>
        </Card>
      </div>

      <Card title={`Mensagens entre módulos (últimos ${status.windowDays} dias)`}>
        {status.modules.map((module) => (
          <Row key={module.module} label={moduleName(module.module)} level={module.stuck > 0 ? 'error' : module.failed > 0 ? 'warning' : 'ok'}>
            {module.failed === 0 && module.stuck === 0
              ? 'Sem problemas'
              : [module.failed > 0 && `${module.failed} com falha`, module.stuck > 0 && `${module.stuck} paradas`].filter(Boolean).join(', ')}
          </Row>
        ))}
      </Card>

      {status.recentFailures.length > 0 && (
        <Card title='Falhas recentes'>
          {status.recentFailures.map((failure, index) => (
            <Detail
              key={`${failure.occurredOnUtc}-${index}`}
              title={`${moduleName(failure.module)} · ${failure.event}`}
              when={failure.occurredOnUtc}
              text={failure.error}
            />
          ))}
        </Card>
      )}

      <Card title={`Webhooks (últimos ${status.windowDays} dias)`}>
        <Row label='Tentando de novo' level={status.webhooksRetrying > 0 ? 'warning' : 'ok'}>{status.webhooksRetrying}</Row>
        <Row label='Sem entrega' level={status.webhooksGivenUp.length > 0 ? 'warning' : 'ok'}>{status.webhooksGivenUp.length}</Row>
        {status.webhooksGivenUp.map((webhook, index) => (
          <Detail
            key={`${webhook.createdOnUtc}-${index}`}
            title={`${webhook.game} · ${webhook.eventType}`}
            when={webhook.createdOnUtc}
            text={`${webhook.attempts} ${webhook.attempts === 1 ? 'tentativa' : 'tentativas'}${webhook.statusCode ? `, HTTP ${webhook.statusCode}` : ''}${webhook.error ? `: ${webhook.error}` : ''}`}
          />
        ))}
      </Card>
    </>
  )
}

function Summary ({ level, text }: { level: Level, text: string }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-2xl border p-4 text-sm font-medium', {
      'border-emerald-500/40 bg-emerald-500/10': level === 'ok',
      'border-amber-500/40 bg-amber-500/10': level === 'warning',
      'border-red-500/40 bg-red-500/10': level === 'error'
    })}
    >
      <LevelIcon level={level} className='size-5' />
      {text}
    </div>
  )
}

function Card ({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <section className='flex flex-col rounded-2xl border bg-card'>
      <h2 className='border-b px-5 py-3 font-semibold'>{title}</h2>
      <div className='flex flex-col divide-y'>{children}</div>
    </section>
  )
}

function Row ({ label, level, children }: PropsWithChildren<{ label: string, level: Level }>) {
  return (
    <div className='flex items-center justify-between gap-3 px-5 py-2.5 text-sm'>
      <span className='flex min-w-0 items-center gap-2'>
        <LevelIcon level={level} className='size-4 shrink-0' />
        <span className='truncate'>{label}</span>
      </span>
      <span className='shrink-0 text-muted-foreground'>{children}</span>
    </div>
  )
}

function Detail ({ title, when, text }: { title: string, when: string, text: string }) {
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

function LevelIcon ({ level, className }: { level: Level, className?: string }) {
  if (level === 'ok') return <CheckCircle2 className={cn('text-emerald-500', className)} />
  if (level === 'warning') return <AlertTriangle className={cn('text-amber-500', className)} />
  return <XCircle className={cn('text-red-500', className)} />
}

function moduleName (schema: string) {
  return schema.charAt(0).toUpperCase() + schema.slice(1)
}

function backupLevel (utc: string | null): Level {
  if (!utc) return 'warning'
  return Date.now() - new Date(utc).getTime() > DATABASE_BACKUP_MAX_HOURS * 3_600_000 ? 'warning' : 'ok'
}

function age (utc: string | null) {
  if (!utc) return 'Nenhum registrado'

  const minutes = Math.floor((Date.now() - new Date(utc).getTime()) / 60_000)
  if (minutes < 1) return 'Agora há pouco'
  if (minutes < 60) return `Há ${minutes} min`
  if (minutes < 48 * 60) return `Há ${Math.floor(minutes / 60)} h`
  return `Há ${Math.floor(minutes / 1440)} dias`
}
