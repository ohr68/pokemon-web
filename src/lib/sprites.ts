const SPRITES_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home'

// The same Pokémon HOME artwork PokéAPI links to, built from the national dex number
// so lists don't need a PokéAPI request per Pokémon.
export function homeSprite (speciesId: number, shiny = false) {
  return shiny ? `${SPRITES_URL}/shiny/${speciesId}.png` : `${SPRITES_URL}/${speciesId}.png`
}
