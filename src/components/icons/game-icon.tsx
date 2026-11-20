import { apiUrl } from '@/api/pokehub/games.ts'
import { cn } from '@/lib/utils.ts'
import { CartridgeIcon } from './cartridge-icon.tsx'

// Default icons by platform, for games without an uploaded icon. GBA is the only platform
// for now; others get their own outline here.
const DEFAULT_ICONS = {
  gba: CartridgeIcon
} as const

export type GamePlatform = keyof typeof DEFAULT_ICONS

export interface GameIconProps {
  // The game's uploaded icon, relative to the API root.
  iconUrl: string | null
  platform?: GamePlatform
  className?: string
  // Classes for the default icon only, such as its color (text-red-500).
  defaultIconClassName?: string
}

// The game's own icon, or its platform's default outline.
export function GameIcon ({ iconUrl, platform = 'gba', className, defaultIconClassName }: GameIconProps) {
  if (iconUrl) {
    return <img src={apiUrl(iconUrl)} alt='' className={cn('object-cover', className)} />
  }

  const DefaultIcon = DEFAULT_ICONS[platform]

  return <DefaultIcon className={cn(className, 'rounded-none', defaultIconClassName)} />
}
