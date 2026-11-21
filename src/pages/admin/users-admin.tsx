import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { fetchManagedUsers, setAdministrator, type ManagedUser } from '@/api/pokehub/users.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { AdminOnly } from './admin-only.tsx'
import { AdminTabs } from './admin-tabs.tsx'

const USERS_KEY = ['pokehub', 'admin', 'users']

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

function UserRow ({ user, isMe }: { user: ManagedUser, isMe: boolean }) {
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const name = `${user.firstName} ${user.lastName}`.trim() || user.email

  async function handleChange () {
    setIsSaving(true)
    try {
      await setAdministrator(user.id, !user.isAdministrator)
      toast.success(user.isAdministrator ? `${name} não é mais administrador.` : `${name} agora é administrador.`)
      setConfirming(false)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível mudar o acesso.')
    } finally {
      setIsSaving(false)
      await queryClient.invalidateQueries({ queryKey: USERS_KEY })
    }
  }

  return (
    <div className='flex flex-wrap items-center justify-between gap-3 p-4'>
      <div className='flex min-w-0 flex-col'>
        <span className='flex flex-wrap items-center gap-2 font-semibold'>
          {name}
          {isMe && <span className='rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'>Você</span>}
          {user.isAdministrator && (
            <span className='flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary'>
              <ShieldCheck className='size-3' /> Administrador
            </span>
          )}
        </span>
        <span className='truncate text-sm text-muted-foreground'>{user.email}</span>
      </div>

      {!(isMe && user.isAdministrator) && (confirming
        ? (
          <div className='flex gap-2'>
            <Button size='sm' variant={user.isAdministrator ? 'destructive' : 'default'} disabled={isSaving} onClick={handleChange}>
              {user.isAdministrator ? 'Confirmar remoção' : 'Confirmar'}
            </Button>
            <Button size='sm' variant='outline' disabled={isSaving} onClick={() => setConfirming(false)}>Cancelar</Button>
          </div>
          )
        : (
          <Button size='sm' variant='outline' onClick={() => setConfirming(true)}>
            {user.isAdministrator ? 'Remover admin' : 'Tornar admin'}
          </Button>
          ))}
    </div>
  )
}
