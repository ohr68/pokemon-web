import { createContext, useContext } from 'react'
import type { GameConnection } from '@/lib/game-connection.ts'

// The game whose save the panel below the emulator works on.
export const GameConnectionContext = createContext<GameConnection | null>(null)

export function useGameConnection (): GameConnection {
  const game = useContext(GameConnectionContext)
  if (!game) throw new Error('useGameConnection must be used inside the game sync panel.')
  return game
}
