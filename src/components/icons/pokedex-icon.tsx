import type { SVGProps } from 'react'
import { cn } from '@/lib/utils.ts'

export interface PokedexIconProps extends SVGProps<SVGSVGElement> {
  // For screen readers; without it the icon is decorative.
  title?: string
}

// A closed Pokédex, drawn like a lucide icon (24×24, 2px stroke in currentColor) so it sits
// beside them in the header and takes the same size and color classes.
export function PokedexIcon ({ title, className, strokeWidth = 2, ...props }: PokedexIconProps) {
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
      <rect x='4' y='2' width='16' height='20' rx='1.5' />
      {/* The lens and the three lights on the lid. */}
      <circle cx='8' cy='6' r='1.5' />
      {/* Filled, so they stay apart at header size. */}
      <g fill='currentColor' stroke='none'>
        <circle cx='12' cy='5.5' r='0.9' />
        <circle cx='14.5' cy='5.5' r='0.9' />
        <circle cx='17' cy='5.5' r='0.9' />
      </g>
      {/* The lid's curved edge, then the hinge down the right side. */}
      <path d='M4 11h3.5c1.8 0 2.2-2.5 4.5-2.5h8' />
      <path d='M16.5 8.5V22' />
      {/* The button and the slot on the front. */}
      <path d='m7.5 14 1.5 1.5-1.5 1.5Z' />
      <path d='M8 19.5h4' />
    </svg>
  )
}
