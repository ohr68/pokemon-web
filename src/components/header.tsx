import { Separator } from '@radix-ui/react-separator'
import { ArrowLeftRight, Gamepad2, Shield, ShoppingBag } from 'lucide-react'
import { usePermissions } from '@/hooks/use-permissions.ts'
import { PokeballIcon } from './icons/pokeball-icon.tsx'
import { PokedexIcon } from './icons/pokedex-icon.tsx'
import { ModeToggle } from './theme/theme-toggle'
import { NavLink } from './nav-link'
import { AccountMenu } from './account-menu'
import HeaderIcon from '@/assets/header-icon.svg'

export function Header () {
  const { isAdmin } = usePermissions()

  return (
    <div className='border-b'>
      <div className='flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:h-16 sm:flex-nowrap sm:gap-6 sm:px-6 sm:py-0'>
        <img src={HeaderIcon} alt='header logo' className='h-10 w-10' />

        <Separator orientation='vertical' className='hidden h-6 sm:block' />

        {/* on phones the nav takes its own row, since it can't share one with the account menu;
            below large screens only the icons show, and the labels stay for screen readers */}
        <nav className='order-last flex w-full items-center justify-between sm:order-none sm:w-auto sm:justify-start sm:space-x-4 lg:space-x-6'>
          <NavLink to='/'>
            <PokedexIcon className='h-5 w-5 lg:h-4 lg:w-4' />
            <span className='sr-only lg:not-sr-only'>Pokédex</span>
          </NavLink>
          <NavLink to='/my-pokemon'>
            <PokeballIcon className='h-5 w-5 lg:h-4 lg:w-4' />
            <span className='sr-only lg:not-sr-only'>Meus Pokémons</span>
          </NavLink>
          <NavLink to='/trades'>
            <ArrowLeftRight className='h-5 w-5 lg:h-4 lg:w-4' />
            <span className='sr-only lg:not-sr-only'>Trocas</span>
          </NavLink>
          <NavLink to='/play'>
            <Gamepad2 className='h-5 w-5 lg:h-4 lg:w-4' />
            <span className='sr-only lg:not-sr-only'>Jogar</span>
          </NavLink>
          <NavLink to='/shop'>
            <ShoppingBag className='h-5 w-5 lg:h-4 lg:w-4' />
            <span className='sr-only lg:not-sr-only'>Loja</span>
          </NavLink>
          {isAdmin && (
            <NavLink to='/admin/games'>
              <Shield className='h-5 w-5 lg:h-4 lg:w-4' />
              <span className='sr-only lg:not-sr-only'>Admin</span>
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
