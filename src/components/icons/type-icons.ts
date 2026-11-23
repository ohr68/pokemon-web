import { createLucideIcon } from 'lucide-react'

// Our own drawings for the 18 types, on Lucide's grid (24px, 2px rounded strokes), so they sit
// beside its icons and take the same props: size, color, and x/y inside the card patterns.

export const NormalTypeIcon = createLucideIcon('normal-type', [
  ['path', { d: 'M12 11.5c-2.8 0-6 3.4-6 6.2 0 1.8 1.3 2.8 2.9 2.8 1.3 0 2-.6 3.1-.6s1.8.6 3.1.6c1.6 0 2.9-1 2.9-2.8 0-2.8-3.2-6.2-6-6.2Z', key: '0' }],
  ['circle', { cx: '5', cy: '11', r: '1.8', key: '1' }],
  ['circle', { cx: '9.2', cy: '5.8', r: '2', key: '2' }],
  ['circle', { cx: '14.8', cy: '5.8', r: '2', key: '3' }],
  ['circle', { cx: '19', cy: '11', r: '1.8', key: '4' }]
])

export const FireTypeIcon = createLucideIcon('fire-type', [
  ['path', { d: 'M12 2.5c.6 3.4 2.4 4.9 4.1 6.6C17.9 10.9 19 13 19 15a7 7 0 0 1-14 0c0-2.2 1-3.9 2.4-5.2.3 1.5 1 2.5 2.1 3.1C9.2 9 10 5 12 2.5Z', key: '0' }],
  ['path', { d: 'M12 22a3 3 0 0 0 3-3c0-1.5-1.2-2.4-3-4.5-1.8 2.1-3 3-3 4.5a3 3 0 0 0 3 3Z', key: '1' }]
])

export const WaterTypeIcon = createLucideIcon('water-type', [
  ['path', { d: 'M12 2.5s7 6.7 7 12a7 7 0 0 1-14 0c0-5.3 7-12 7-12Z', key: '0' }],
  ['path', { d: 'M8.5 15a3.5 3.5 0 0 0 3 3.4', key: '1' }]
])

export const GrassTypeIcon = createLucideIcon('grass-type', [
  ['path', { d: 'M20 4c-8 0-15 3-15 11 0 1.8.6 3.2 1.5 4.5C8 20.5 9.4 21 11 21c7 0 9-8 9-17Z', key: '0' }],
  ['path', { d: 'M3 22c2.5-5.5 6.5-9.5 11.5-12', key: '1' }],
  ['path', { d: 'M9.5 15.5h4.5', key: '2' }],
  ['path', { d: 'M11.5 12.5V8', key: '3' }]
])

export const ElectricTypeIcon = createLucideIcon('electric-type', [
  ['path', { d: 'M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.5L13.5 2Z', key: '0' }]
])

export const IceTypeIcon = createLucideIcon('ice-type', [
  ['path', { d: 'M12 2L12 12', key: '0' }],
  ['path', { d: 'M10 4L12 6', key: '1' }],
  ['path', { d: 'M14 4L12 6', key: '2' }],
  ['path', { d: 'M20.66 7L12 12', key: '3' }],
  ['path', { d: 'M17.93 6.27L17.2 9', key: '4' }],
  ['path', { d: 'M19.93 9.73L17.2 9', key: '5' }],
  ['path', { d: 'M20.66 17L12 12', key: '6' }],
  ['path', { d: 'M19.93 14.27L17.2 15', key: '7' }],
  ['path', { d: 'M17.93 17.73L17.2 15', key: '8' }],
  ['path', { d: 'M12 22L12 12', key: '9' }],
  ['path', { d: 'M14 20L12 18', key: '10' }],
  ['path', { d: 'M10 20L12 18', key: '11' }],
  ['path', { d: 'M3.34 17L12 12', key: '12' }],
  ['path', { d: 'M6.07 17.73L6.8 15', key: '13' }],
  ['path', { d: 'M4.07 14.27L6.8 15', key: '14' }],
  ['path', { d: 'M3.34 7L12 12', key: '15' }],
  ['path', { d: 'M4.07 9.73L6.8 9', key: '16' }],
  ['path', { d: 'M6.07 6.27L6.8 9', key: '17' }]
])

export const FightingTypeIcon = createLucideIcon('fighting-type', [
  ['path', { d: 'M8 17.5C5.5 16.5 4 14.3 4 11.5 4 7 7.5 4 12 4h2.5C18.6 4 21 6.9 21 10.5c0 3.8-2.7 7-6.5 7H8Z', key: '0' }],
  ['path', { d: 'M8 17.5V21h7v-3.5', key: '1' }],
  ['path', { d: 'M4.5 9.5c2-.7 4.2-.2 5.5 1.5.8 1 .9 2.3.5 3.5', key: '2' }]
])

export const PoisonTypeIcon = createLucideIcon('poison-type', [
  ['path', { d: 'M8.5 2.5h7', key: '0' }],
  ['path', { d: 'M10 2.5v6.2L4.6 18a2.4 2.4 0 0 0 2.1 3.5h10.6a2.4 2.4 0 0 0 2.1-3.5L14 8.7V2.5', key: '1' }],
  ['path', { d: 'M7.3 14.5h9.4', key: '2' }],
  ['path', { d: 'M10 18h.01', key: '3' }],
  ['path', { d: 'M14.5 17.5h.01', key: '4' }]
])

export const GroundTypeIcon = createLucideIcon('ground-type', [
  ['path', { d: 'M2 18c2.5-5 5.5-9 9-9 2 0 3 1.2 4.2 2.7.9-.8 1.8-1.2 2.8-1.2 1.9 0 3 3 4 7.5Z', key: '0' }],
  ['path', { d: 'M2 21.5h20', key: '1' }],
  ['path', { d: 'M8 14.5h3', key: '2' }],
  ['path', { d: 'M14 15h3', key: '3' }]
])

export const FlyingTypeIcon = createLucideIcon('flying-type', [
  ['path', { d: 'M18.6 2.2C17.6 6 15.6 7.8 12.5 9.3 8.5 11.2 5 13 5 17.5 5 20.5 6.3 21.8 8.8 21.8 10.8 21.8 12 20.9 11.6 19.9 11.2 19 10 18.6 8.9 18.6 11.4 19 14.9 18.9 15.2 17.2 15.4 16.1 13.8 15.8 12.2 15.9 14.8 15.9 17.9 15 17.9 13.5 17.9 12.6 15.8 12.6 14.2 13 16.6 12.4 19 11 18.9 9.9 18.8 9 17 8.9 15.7 9.4 17.8 7.5 19.6 5.5 18.6 2.2Z', key: '0' }]
])

export const PsychicTypeIcon = createLucideIcon('psychic-type', [
  ['path', { d: 'M2.5 15s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z', key: '0' }],
  ['path', { d: 'M12 2.5V5', key: '1' }],
  ['path', { d: 'M5.5 4 7 6', key: '2' }],
  ['path', { d: 'M18.5 4 17 6', key: '3' }],
  ['circle', { cx: '12', cy: '15', r: '2.5', key: '4' }]
])

export const BugTypeIcon = createLucideIcon('bug-type', [
  ['ellipse', { cx: '12', cy: '14.5', rx: '5', ry: '7', key: '0' }],
  ['path', { d: 'M12 7.5v14', key: '1' }],
  ['path', { d: 'M9.5 8.5 7 3', key: '2' }],
  ['path', { d: 'M14.5 8.5 17 3', key: '3' }],
  ['path', { d: 'M7.3 11 3.5 9', key: '4' }],
  ['path', { d: 'M7 15H3', key: '5' }],
  ['path', { d: 'M7.9 18.5 4.5 21', key: '6' }],
  ['path', { d: 'M16.7 11l3.8-2', key: '7' }],
  ['path', { d: 'M17 15h4', key: '8' }],
  ['path', { d: 'M16.1 18.5l3.4 2.5', key: '9' }]
])

export const RockTypeIcon = createLucideIcon('rock-type', [
  ['path', { d: 'M7 5.5 14.5 3 20 8l1.5 8-5 5H7l-4.5-5.5L4 9Z', key: '0' }],
  ['path', { d: 'M4 9l5.5 2 5-8', key: '1' }],
  ['path', { d: 'M9.5 11 16 14l5.5 2', key: '2' }],
  ['path', { d: 'M9.5 11 8 16', key: '3' }]
])

export const GhostTypeIcon = createLucideIcon('ghost-type', [
  ['path', { d: 'M5 21.5V11a7 7 0 0 1 14 0v10.5l-2.3-1.8-2.4 1.8-2.3-1.8-2.3 1.8-2.4-1.8Z', key: '0' }],
  ['path', { d: 'M9.5 11h.01', key: '1' }],
  ['path', { d: 'M14.5 11h.01', key: '2' }]
])

export const DragonTypeIcon = createLucideIcon('dragon-type', [
  ['path', { d: 'M15.5 5.5C14.6 3.9 13 2.8 11.6 3.1 10 3.4 9.5 5 10 6.6c.5 1.7 1.5 2.6 2.3 3.9.9 1.5 1.3 3.3.2 4.7-.8 1-2.2 1.2-2.7 2.4-.3.8-.2 2-.8 3.4', key: '0' }],
  ['path', { d: 'M10.8 8.6C8.6 9.2 6.3 8.5 4.6 6.5 2.5 8 1.5 11 2 15c1-1 2-1.8 3-1.8s1.3 1.3 2 1.3 1.1-1.5 2.3-1.5', key: '1' }],
  ['path', { d: 'M11.4 8.7c2.4.6 5.6.4 8-2.2 2.1 1.5 3 4.5 2.6 8.5-1-1-2-1.8-3-1.8s-1.3 1.3-2 1.3-.9-1.1-1.5-1.3', key: '2' }]
])

export const DarkTypeIcon = createLucideIcon('dark-type', [
  ['path', { d: 'M20.5 14.5A9 9 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z', key: '0' }],
  ['path', { d: 'M17 3.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z', key: '1' }]
])

export const SteelTypeIcon = createLucideIcon('steel-type', [
  ['path', { d: 'M12 2.5 20.5 7.3v9.4L12 21.5l-8.5-4.8V7.3Z', key: '0' }],
  ['circle', { cx: '12', cy: '12', r: '3.5', key: '1' }]
])

export const FairyTypeIcon = createLucideIcon('fairy-type', [
  ['path', { d: 'M12 11C10.5 6.5 7.5 3.5 4.5 4 2.5 4.4 2.5 8 4.5 10.5 6.5 12.5 9.5 12 12 11Z', key: '0' }],
  ['path', { d: 'M12 11c1.5-4.5 4.5-7.5 7.5-7 2 .4 2 4 0 6.5-2 2-5 1.5-7.5.5Z', key: '1' }],
  ['path', { d: 'M12 12.5c-2.5 0-6 1-6.5 3.5-.4 2.3 2 3.5 3.7 2.8 1.8-.8 2.8-3.5 2.8-6.3Z', key: '2' }],
  ['path', { d: 'M12 12.5c2.5 0 6 1 6.5 3.5.4 2.3-2 3.5-3.7 2.8-1.8-.8-2.8-3.5-2.8-6.3Z', key: '3' }],
  ['path', { d: 'M12 8v13', key: '4' }]
])
