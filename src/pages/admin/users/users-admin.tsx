import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchManagedUsers } from '@/api/pokehub/users.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { AdminOnly } from '../admin-only.tsx'
import { AdminTabs } from '../admin-tabs.tsx'
import { USERS_KEY } from './users-key.ts'
import { UserRow } from './user-row.tsx'

export function UsersAdmin () {
  return (
    <AdminOnly>
      <UsersAdminPage />
    </AdminOnly>
  )
}

function UsersAdminPage () {
  const auth = useAuth()
  const users = useQuery({ queryKey: USERS_KEY, queryFn: fetchManagedUsers })
  const myEmail = auth.user?.profile.email?.toLowerCase()

  return (
    <>
      <Seo title='Admin · Usuários' description='Gerencie quem é administrador' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <AdminTabs />

        <div className='flex flex-col gap-1'>
          <h1 className='text-3xl font-bold tracking-tight'>Usuários</h1>
          <p className='text-sm text-muted-foreground'>
            Administradores gerenciam jogos, loja, usuários e o sistema. Ninguém pode remover o próprio acesso.
          </p>
        </div>

        {users.isLoading && <PageLoading />}
        {users.isError && <p className='text-sm text-red-500'>{getProblem(users.error)?.detail ?? 'Não foi possível carregar os usuários.'}</p>}

        {users.data && (
          <div className='flex flex-col divide-y rounded-2xl border'>
            {users.data.map((user) => (
              <UserRow key={user.id} user={user} isMe={user.email.toLowerCase() === myEmail} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
