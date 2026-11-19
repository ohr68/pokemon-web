import {
  AnvilIcon,
  BrainIcon,
  BugIcon,
  CircleHelpIcon,
  CircleSlashIcon,
  DropletIcon,
  FlameIcon,
  GhostIcon,
  HandFistIcon,
  LeafIcon,
  MoonIcon,
  MountainIcon,
  ShellIcon,
  SkullIcon,
  SnowflakeIcon,
  SparklesIcon,
  StoneIcon,
  WindIcon,
  ZapIcon,
  type LucideIcon
} from 'lucide-react'

export interface PokemonTypeStyle {
  icon: LucideIcon
  badge: string
  iconColor: string
  gradient: string
}

export const pokemonTypes: Record<string, PokemonTypeStyle> = {
  grass: {
    icon: LeafIcon,
    badge: 'bg-emerald-600',
    iconColor: 'text-emerald-300',
    gradient: 'from-green-300/60 to-emerald-700/90'
  },
  fire: {
    icon: FlameIcon,
    badge: 'bg-red-600',
    iconColor: 'text-red-300',
    gradient: 'from-orange-300/60 to-red-700/90'
  },
  water: {
    icon: DropletIcon,
    badge: 'bg-blue-600',
    iconColor: 'text-blue-300',
    gradient: 'from-sky-300/60 to-blue-700/90'
  },
  poison: {
    icon: SkullIcon,
    badge: 'bg-fuchsia-600',
    iconColor: 'text-fuchsia-300',
    gradient: 'from-fuchsia-200/60 to-fuchsia-600/90'
  },
  ghost: {
    icon: GhostIcon,
    badge: 'bg-violet-600',
    iconColor: 'text-violet-300',
    gradient: 'from-violet-200/60 to-violet-700/90'
  },
  flying: {
    icon: WindIcon,
    badge: 'bg-cyan-600',
    iconColor: 'text-cyan-300',
    gradient: 'from-sky-500/60 to-sky-200/90'
  },
  bug: {
    icon: BugIcon,
    badge: 'bg-lime-600',
    iconColor: 'text-lime-300',
    gradient: 'from-lime-100/60 to-lime-600/90'
  },
  normal: {
    icon: CircleSlashIcon,
    badge: 'bg-slate-600',
    iconColor: 'text-slate-200',
    gradient: 'from-slate-200/60 to-slate-800/90'
  },
  rock: {
    icon: StoneIcon,
    badge: 'bg-gray-600',
    iconColor: 'text-gray-300',
    gradient: 'from-gray-200/60 to-gray-600/90'
  },
  ground: {
    icon: MountainIcon,
    badge: 'bg-amber-700',
    iconColor: 'text-amber-300',
    gradient: 'from-amber-300/60 to-amber-700/90'
  },
  fighting: {
    icon: HandFistIcon,
    badge: 'bg-neutral-600',
    iconColor: 'text-neutral-300',
    gradient: 'from-neutral-100/60 to-neutral-600/90'
  },
  psychic: {
    icon: BrainIcon,
    badge: 'bg-indigo-600',
    iconColor: 'text-indigo-300',
    gradient: 'from-indigo-100/60 to-indigo-600/90'
  },
  fairy: {
    icon: SparklesIcon,
    badge: 'bg-pink-500',
    iconColor: 'text-pink-300',
    gradient: 'from-pink-200/60 to-pink-600/90'
  },
  electric: {
    icon: ZapIcon,
    badge: 'bg-yellow-600',
    iconColor: 'text-yellow-300',
    gradient: 'from-yellow-100/60 to-yellow-600/90'
  },
  steel: {
    icon: AnvilIcon,
    badge: 'bg-slate-400',
    iconColor: 'text-slate-200',
    gradient: 'from-zinc-400/60 to-zinc-100/90'
  },
  ice: {
    icon: SnowflakeIcon,
    badge: 'bg-sky-400',
    iconColor: 'text-sky-200',
    gradient: 'from-sky-100/60 to-sky-400/90'
  },
  dragon: {
    icon: ShellIcon,
    badge: 'bg-teal-600',
    iconColor: 'text-teal-300',
    gradient: 'from-sky-100/60 to-emerald-400/90'
  },
  dark: {
    icon: MoonIcon,
    badge: 'bg-slate-900 border-slate-500',
    iconColor: 'text-slate-200',
    gradient: 'from-slate-600/60 to-slate-800/90'
  }
}

export const fallbackType: PokemonTypeStyle = {
  icon: CircleHelpIcon,
  badge: 'bg-slate-800',
  iconColor: 'text-slate-200',
  gradient: 'from-slate-600/60 to-slate-800/90'
}

export function getTypeStyle (type?: string) {
  return pokemonTypes[type ?? ''] ?? fallbackType
}
