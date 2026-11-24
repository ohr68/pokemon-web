// Each region's gym badges, in the order the save stores them.
export interface GameBadge {
  code: string
  name: string
}

export const KANTO_BADGES: readonly GameBadge[] = [
  { code: 'boulder', name: 'Insígnia da Rocha' },
  { code: 'cascade', name: 'Insígnia da Cascata' },
  { code: 'thunder', name: 'Insígnia do Trovão' },
  { code: 'rainbow', name: 'Insígnia do Arco-Íris' },
  { code: 'soul', name: 'Insígnia da Alma' },
  { code: 'marsh', name: 'Insígnia do Pântano' },
  { code: 'volcano', name: 'Insígnia do Vulcão' },
  { code: 'earth', name: 'Insígnia da Terra' }
]

export const HOENN_BADGES: readonly GameBadge[] = [
  { code: 'stone', name: 'Insígnia da Pedra' },
  { code: 'knuckle', name: 'Insígnia do Punho' },
  { code: 'dynamo', name: 'Insígnia Dínamo' },
  { code: 'heat', name: 'Insígnia do Calor' },
  { code: 'balance', name: 'Insígnia do Equilíbrio' },
  { code: 'feather', name: 'Insígnia da Pena' },
  { code: 'mind', name: 'Insígnia da Mente' },
  { code: 'rain', name: 'Insígnia da Chuva' }
]

/**
 * The badge set a game reported, when its badges show which region it is. With none earned
 * yet, every region fits, so there's no telling.
 */
export function findBadgeSet (codes: string[], total: number): readonly GameBadge[] | null {
  const fits = [KANTO_BADGES, HOENN_BADGES].filter((set) =>
    set.length === total && codes.every((code) => set.some((b) => b.code === code)))

  return fits.length === 1 ? fits[0] : null
}
