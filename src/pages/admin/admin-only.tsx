import type { PropsWithChildren } from 'react'
import { ShieldAlert } from 'lucide-react'
import { PageLoading } from '@/components/page-loading.tsx'
import { usePermissions } from '@/hooks/use-permissions.ts'

// The admin pages show only for users who manage games; the API checks every request anyway.
export function AdminOnly ({ children }: PropsWithChildren) {
  const { isAdmin, isLoaded } = usePermissions()

  if (!isLoaded) return <PageLoading />

  if (!isAdmin) {
    return (
      <div className='mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border p-8 text-center text-muted-foreground'>
        <ShieldAlert className='size-10' />
        Esta área é só para administradores.
      </div>
    )
  }

  return children
}
