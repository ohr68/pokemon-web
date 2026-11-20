import { Separator } from '@radix-ui/react-separator'
import { ArrowLeftRight, Gamepad2, Home, List, Shield } from 'lucide-react'
import { usePermissions } from '@/hooks/use-permissions.ts'
import { ModeToggle } from './theme/theme-toggle'
import { NavLink } from './nav-link'
import { AccountMenu } from './account-menu'
import HeaderIcon from '@/assets/header-icon.svg'

export function Header () {
  const { isAdmin } = usePermissions()

  return (
    <div className='border-b'>
      <div className='flex h-16 items-center gap-4 px-4 sm:gap-6 sm:px-6'>
        <img src={HeaderIcon} alt='header logo' className='h-10 w-10' />

        <Separator orientation='vertical' className='h-6' />

        {/* on phones only the icons show; the labels stay for screen readers */}
        <nav className='flex items-center space-x-4 lg:space-x-6'>
          <NavLink to='/'>
            <Home className='h-5 w-5 sm:h-4 sm:w-4' />
            <span className='sr-only sm:not-sr-only'>Início</span>
          </NavLink>
          <NavLink to='/my-pokemon'>
            <List className='h-5 w-5 sm:h-4 sm:w-4' />
            <span className='sr-only sm:not-sr-only'>Meus Pokémons</span>
          </NavLink>
          <NavLink to='/trades'>
            <ArrowLeftRight className='h-5 w-5 sm:h-4 sm:w-4' />
            <span className='sr-only sm:not-sr-only'>Trocas</span>
          </NavLink>
          <NavLink to='/play'>
            <Gamepad2 className='h-5 w-5 sm:h-4 sm:w-4' />
            <span className='sr-only sm:not-sr-only'>Jogar</span>
          </NavLink>
          {isAdmin && (
            <NavLink to='/admin/games'>
              <Shield className='h-5 w-5 sm:h-4 sm:w-4' />
              <span className='sr-only sm:not-sr-only'>Admin</span>
            </NavLink>
          )}
        </nav>

        <div className='ml-auto flex items-center gap-2'>
          <ModeToggle />
          <AccountMenu />
        </div>
      </div>
    </div>
  )
}
