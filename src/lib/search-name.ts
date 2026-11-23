const normalize = (text: string) => text
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '')

// Ignores case, accents, spaces and hyphens: "mr mime" finds mr-mime and "poke ball" finds
// Poké Ball. A number also finds the entry with that exact id.
export function matchesSearch (search: string, name: string, id: number) {
  const term = normalize(search)
  if (!term) return true

  return normalize(name).includes(term) || String(id) === term.replace(/^0+/, '')
}
