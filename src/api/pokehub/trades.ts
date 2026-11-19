import type { Trade, TrainerShowcase } from '@/@types/pokehub.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'

export async function fetchTrainerByCode ({ code }: { code: string }): Promise<TrainerShowcase> {
  const response = await pokehubApi.get<TrainerShowcase>(`pokedex/trainers/by-code/${encodeURIComponent(code)}`)

  return response.data
}

export async function fetchMyTrades (): Promise<Trade[]> {
  const response = await pokehubApi.get<Trade[]>('trades')

  return response.data
}

export interface ProposeTradeBody {
  recipientId: string
  offeredPokemonId: string
  requestedPokemonId: string
}

export async function proposeTrade (body: ProposeTradeBody): Promise<string> {
  const response = await pokehubApi.post<string>('trades', body)

  return response.data
}

export async function answerTrade ({ tradeId, action }: { tradeId: string, action: 'accept' | 'reject' | 'cancel' }) {
  await pokehubApi.post(`trades/${tradeId}/${action}`)
}
