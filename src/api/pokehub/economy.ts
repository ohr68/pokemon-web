import { pokehubApi } from '@/lib/pokehub-api.ts'

export type CoinReason = 'caught_shiny' | 'caught_rare' | 'earned_badge' | 'earned_trophy' | 'leveled_up' | 'purchase' | 'refund'

export interface Wallet {
  balance: number
  // Positive when earned, negative when spent; newest first.
  recent: Array<{ reason: CoinReason, amount: number, occurredOnUtc: string }>
}

export interface ShopOffer {
  id: string
  speciesId: number
  speciesName: string
  isRare: boolean
  level: number
  isShiny: boolean
  price: number
  // How many are left; null when there is no limit.
  stock: number | null
  isActive: boolean
}

export interface PurchaseResult {
  purchaseId: string
  pokemonId: string
  balance: number
}

export async function fetchMyWallet (): Promise<Wallet> {
  return (await pokehubApi.get<Wallet>('economy/me/wallet')).data
}

export async function fetchShop (): Promise<ShopOffer[]> {
  return (await pokehubApi.get<ShopOffer[]>('economy/shop')).data
}

export async function buyOffer (offerId: string): Promise<PurchaseResult> {
  return (await pokehubApi.post<PurchaseResult>(`economy/shop/${offerId}/buy`)).data
}

// Admin

export async function fetchManagedOffers (): Promise<ShopOffer[]> {
  return (await pokehubApi.get<ShopOffer[]>('economy/shop/manage')).data
}

export async function createOffer (input: { speciesId: number, level: number, isShiny: boolean, price: number, stock: number | null }): Promise<string> {
  return (await pokehubApi.post<string>('economy/shop/offers', input)).data
}

export async function updateOffer (offerId: string, input: { price: number, stock: number | null, isActive: boolean }) {
  await pokehubApi.put(`economy/shop/offers/${offerId}`, input)
}

// Bag items

export interface GameItem {
  id: number
  name: string
  pocket: string
}

export interface ItemOffer {
  id: string
  itemId: number
  itemName: string
  pocket: string
  // How many of the item one purchase gives.
  quantity: number
  price: number
  stock: number | null
  isActive: boolean
}

// Bought and waiting to enter a game's bag.
export interface AwaitingItem {
  id: string
  itemId: number
  itemName: string
  pocket: string
  quantity: number
  purchasedOnUtc: string
  // The game it was bought for; empty for purchases from before the player chose one.
  gameId: string | null
  gameName: string | null
}

export async function fetchItemOffers (): Promise<ItemOffer[]> {
  return (await pokehubApi.get<ItemOffer[]>('economy/shop/items')).data
}

// The item goes to this game's bag.
export async function buyItemOffer (offerId: string, gameId: string): Promise<{ purchaseId: string, balance: number }> {
  return (await pokehubApi.post<{ purchaseId: string, balance: number }>(`economy/shop/items/${offerId}/buy`, { gameId })).data
}

// The items waiting for this game's bag.
export async function fetchAwaitingItems (gameId: string): Promise<AwaitingItem[]> {
  return (await pokehubApi.get<AwaitingItem[]>('economy/me/items', { params: { gameId } })).data
}

export async function markItemsDelivered (purchaseIds: string[]) {
  await pokehubApi.post('economy/me/items/delivered', { purchaseIds })
}

export async function fetchItemCatalog (): Promise<GameItem[]> {
  return (await pokehubApi.get<GameItem[]>('economy/shop/items/catalog')).data
}

export async function fetchManagedItemOffers (): Promise<ItemOffer[]> {
  return (await pokehubApi.get<ItemOffer[]>('economy/shop/items/manage')).data
}

export async function createItemOffer (input: { itemId: number, quantity: number, price: number, stock: number | null }): Promise<string> {
  return (await pokehubApi.post<string>('economy/shop/items', input)).data
}

export async function updateItemOffer (offerId: string, input: { price: number, stock: number | null, isActive: boolean }) {
  await pokehubApi.put(`economy/shop/items/${offerId}`, input)
}
