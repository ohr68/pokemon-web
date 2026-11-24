// Every game on PokeHub is a Pokémon game, so labels drop the word: "Pokémon FireRed" reads
// as "FireRed". A game's own page and the game list keep its full name.
export function shortGameName (name: string): string {
  return name.replace(/^Pok[eé]mon\s+/i, '').trim() || name
}
