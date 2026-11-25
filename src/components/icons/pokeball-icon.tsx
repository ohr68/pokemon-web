import type { SVGProps } from 'react'
import { cn } from '@/lib/utils.ts'

export interface PokeballIconProps extends SVGProps<SVGSVGElement> {
  // For screen readers; without it the icon is decorative.
  title?: string
}

// A Poké Ball outline, drawn like a lucide icon (24×24, 2px stroke in currentColor) so it sits
// beside them in the header and takes the same size and color classes.
export function PokeballIcon ({ title, className, strokeWidth = 2, ...props }: PokeballIconProps) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={strokeWidth}
      strokeLinecap='round'
      strokeLinejoin='round'
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      className={cn('size-6', className)}
      {...props}
    >
      {title && <title>{title}</title>}
      <circle cx='12' cy='12' r='10' />
      <circle cx='12' cy='12' r='3' />
      {/* The band stops at the button. */}
      <path d='M2 12h7m6 0h7' />
    </svg>
  )
}
