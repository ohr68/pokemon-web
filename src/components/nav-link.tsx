import type { NavLinkProps } from '@/@types/nav-link-props'
import { Link, useLocation } from 'react-router-dom'

export function NavLink (props: NavLinkProps) {
  const { pathname } = useLocation()

  return (
    <Link
      data-current={pathname === props.to}
      className='flex items-center gap-1.5 p-2.5 font-medium text-muted-foreground sm:p-0
      hover:text-foreground data-[current=true]:text-foreground'
      {...props}
    />
  )
}
