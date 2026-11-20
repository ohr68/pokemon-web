import type { SVGProps } from 'react'
import { cn } from '@/lib/utils.ts'

export interface CartridgeIconProps extends SVGProps<SVGSVGElement> {
  // For screen readers; without it the icon is decorative.
  title?: string
}

// A GBA cartridge outline. It draws in currentColor, so a text color class recolors it
// (text-red-500, text-muted-foreground, ...).
export function CartridgeIcon ({ title, className, strokeWidth = 2.5, ...props }: CartridgeIconProps) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      // Cropped to the cartridge, so it fills square slots.
      viewBox='17 19 120 73'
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
      <path d='M30 22h92.5a3 3 0 0 1 2.8 1.9l1.5 3.4a2 2 0 0 0 1.8 1.2h2.4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-1v42.8a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4V46.5h-1a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2h1.5a2 2 0 0 0 1.8-1.1l1.8-3.6A3.2 3.2 0 0 1 30 22Z' />
      <path d='M20 37.2h3.5m106 0h3.5' />
      <rect x='36.5' y='41.5' width='80' height='37.5' rx='4.5' />
    </svg>
  )
}
