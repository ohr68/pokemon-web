import { describe, expect, it } from 'vitest'
import { heldItemLabel } from './held-item.ts'

const items = [
  { id: 126, name: 'cheri-berry', gen3Index: 133, modernIndex: 149 },
  { id: 211, name: 'leftovers', gen3Index: 200, modernIndex: 234 },
  { id: 583, name: 'rocky-helmet', gen3Index: null, modernIndex: 540 }
]

describe('heldItemLabel', () => {
  it('reads a Gen 3 number as Gen 3 games number items', () => {
    expect(heldItemLabel({ heldItemId: 133, heldItemNumbering: 'gen3' }, items)).toBe('Cheri Berry')
  })

  it('reads a 3DS number as X to Ultra Moon number items', () => {
    expect(heldItemLabel({ heldItemId: 540, heldItemNumbering: 'modern' }, items)).toBe('Rocky Helmet')
    expect(heldItemLabel({ heldItemId: 133, heldItemNumbering: 'modern' }, items)).toBe('#133')
  })

  it('shows the number when the numbering or the item is unknown', () => {
    expect(heldItemLabel({ heldItemId: 200 }, items)).toBe('#200')
    expect(heldItemLabel({ heldItemId: 200, heldItemNumbering: 'gen3' }, undefined)).toBe('#200')
  })

  it('says when there is no item', () => {
    expect(heldItemLabel({ heldItemId: 0, heldItemNumbering: 'gen3' }, items)).toBe('Nenhum')
  })
})
