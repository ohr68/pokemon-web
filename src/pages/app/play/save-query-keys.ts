// Per game, so one game's backups or deliveries never show in another's panel. FireRed's keys
// are the ones it had before there were other games.
export const saveBackupsQueryKey = (game: { slug: string }) => [game.slug, 'save-files']
export const deliveriesQueryKey = (game: { slug: string }) => [game.slug, 'deliveries']
// Under ['pokehub'], so a purchase in the shop refreshes it.
export const awaitingItemsKey = (game: { id: string }) => ['pokehub', 'me', 'items', game.id]
