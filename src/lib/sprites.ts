const SPRITES_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home'

// The same Pokémon HOME artwork PokéAPI links to, built from the national dex number
// so lists don't need a PokéAPI request per Pokémon.
export function homeSprite (speciesId: number, shiny = false) {
  return shiny ? `${SPRITES_URL}/shiny/${speciesId}.png` : `${SPRITES_URL}/${speciesId}.png`
}

// PokéAPI's item sprites are named after the item: "Poké Ball" is poke-ball.png.
export function itemSprite (name: string) {
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-')
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`
}
