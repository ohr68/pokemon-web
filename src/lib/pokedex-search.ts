// What the Pokédex search sends to PokeHub: part of a name, or a Pokédex number. A number may
// be typed as #25 or 025, as the cards show it, while PokeHub matches it exactly as 25.
export function normalizePokedexSearch (text: string): string | undefined {
  const trimmed = text.trim().replace(/^#\s*/, '')
  if (trimmed === '') return undefined

  return /^\d+$/.test(trimmed) ? String(Number(trimmed)) : trimmed
}
