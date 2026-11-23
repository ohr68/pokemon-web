import { type SystemStatus } from '@/api/pokehub/system.ts'
import { type Level, SERVICE_NAMES, age, backupLevel, moduleName } from './system-status.ts'
import { StatusCard } from './status-card.tsx'
import { StatusDetail } from './status-detail.tsx'
import { StatusRow } from './status-row.tsx'
import { StatusSummary } from './status-summary.tsx'

export function StatusView ({ status }: { status: SystemStatus }) {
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
      <StatusSummary level={level} text={problems.length > 0 ? `Precisa de atenção: ${problems.join(', ')}.` : 'Tudo certo.'} />

      <div className='grid gap-6 md:grid-cols-2'>
        <StatusCard title='Serviços'>
          {status.services.map((service) => (
            <StatusRow key={service.name} label={SERVICE_NAMES[service.name] ?? service.name} level={service.status === 'Healthy' ? 'ok' : service.status === 'Degraded' ? 'warning' : 'error'}>
              {service.status === 'Healthy' ? 'Funcionando' : service.status === 'Degraded' ? 'Instável' : 'Fora do ar'}
            </StatusRow>
          ))}
        </StatusCard>

        <StatusCard title='Backups'>
          <StatusRow label='Banco de dados (diário)' level={databaseBackup}>{age(status.backups.databaseUtc)}</StatusRow>
          <StatusRow label='Keycloak (manual)' level={status.backups.identityUtc ? 'ok' : 'warning'}>{age(status.backups.identityUtc)}</StatusRow>
        </StatusCard>
      </div>

      <StatusCard title={`Mensagens entre módulos (últimos ${status.windowDays} dias)`}>
        {status.modules.map((module) => (
          <StatusRow key={module.module} label={moduleName(module.module)} level={module.stuck > 0 ? 'error' : module.failed > 0 ? 'warning' : 'ok'}>
            {module.failed === 0 && module.stuck === 0
              ? 'Sem problemas'
              : [module.failed > 0 && `${module.failed} com falha`, module.stuck > 0 && `${module.stuck} paradas`].filter(Boolean).join(', ')}
          </StatusRow>
        ))}
      </StatusCard>

      {status.recentFailures.length > 0 && (
        <StatusCard title='Falhas recentes'>
          {status.recentFailures.map((failure, index) => (
            <StatusDetail
              key={`${failure.occurredOnUtc}-${index}`}
              title={`${moduleName(failure.module)} · ${failure.event}`}
              when={failure.occurredOnUtc}
              text={failure.error}
            />
          ))}
        </StatusCard>
      )}

      <StatusCard title={`Webhooks (últimos ${status.windowDays} dias)`}>
        <StatusRow label='Tentando de novo' level={status.webhooksRetrying > 0 ? 'warning' : 'ok'}>{status.webhooksRetrying}</StatusRow>
        <StatusRow label='Sem entrega' level={status.webhooksGivenUp.length > 0 ? 'warning' : 'ok'}>{status.webhooksGivenUp.length}</StatusRow>
        {status.webhooksGivenUp.map((webhook, index) => (
          <StatusDetail
            key={`${webhook.createdOnUtc}-${index}`}
            title={`${webhook.game} · ${webhook.eventType}`}
            when={webhook.createdOnUtc}
            text={`${webhook.attempts} ${webhook.attempts === 1 ? 'tentativa' : 'tentativas'}${webhook.statusCode ? `, HTTP ${webhook.statusCode}` : ''}${webhook.error ? `: ${webhook.error}` : ''}`}
          />
        ))}
      </StatusCard>
    </>
  )
}
