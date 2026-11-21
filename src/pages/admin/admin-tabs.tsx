import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils.ts'

// Switches between the admin areas.
export function AdminTabs () {
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn('-mb-px border-b-2 px-1 pb-2 text-sm font-medium transition-colors', isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')

  return (
    <nav className='flex gap-6 border-b'>
      <NavLink to='/admin/games' className={tab}>Jogos</NavLink>
      <NavLink to='/admin/shop' className={tab}>Loja</NavLink>
      <NavLink to='/admin/users' className={tab}>Usuários</NavLink>
      <NavLink to='/admin/system' className={tab}>Sistema</NavLink>
    </nav>
  )
}
