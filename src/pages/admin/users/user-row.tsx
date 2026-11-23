import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { setAdministrator, type ManagedUser } from '@/api/pokehub/users.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { USERS_KEY } from './users-key.ts'

export function UserRow ({ user, isMe }: { user: ManagedUser, isMe: boolean }) {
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
