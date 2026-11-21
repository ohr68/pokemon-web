// Saves brought in from other emulators, flash carts or cartridge dumpers. They're the same
// raw file the game writes (.sav, or .srm in RetroArch), but some tools add bytes after it,
// and the file may be from another Generation III game.

import { findLatestSlot, Gen3SaveError, readGen3Save } from './save-reader.ts'
import { decodeText } from './text.ts'

// FireRed/LeafGreen use 128 KB flash.
export const FRLG_SAVE_SIZE = 0x20000

// Section 0 records which game wrote the save: 1 for FireRed/LeafGreen, 0 for Ruby/Sapphire,
// a random key for Emerald.
const GAME_CODE_OFFSET = 0xAC
const FRLG_GAME_CODE = 1

export interface SaveSummary {
  playerName: string
  // The trainer id players see in the game (the low 16 bits).
  trainerId: number
  badges: number
  pokemon: number
}

export interface PreparedSave {
  bytes: ArrayBuffer
  summary: SaveSummary
  // What was changed to make it fit, to tell the player.
  notes: string[]
}

/**
 * Checks an imported file is a FireRed/LeafGreen save and returns it as the game expects
 * it (exactly 128 KB). Throws Gen3SaveError, with a message for the player, when it isn't.
 */
export function prepareImportedSave (file: ArrayBuffer): PreparedSave {
  const notes: string[] = []

  if (file.byteLength < FRLG_SAVE_SIZE) {
    throw new Gen3SaveError(
      `Esse arquivo tem ${Math.round(file.byteLength / 1024)} KB, e um save de FireRed/LeafGreen tem 128 KB. ` +
      'Ele pode ser de outro jogo ou de um formato que não é o save bruto (estados rápidos não servem).'
    )
  }

  let bytes = file
  if (file.byteLength > FRLG_SAVE_SIZE) {
    bytes = file.slice(0, FRLG_SAVE_SIZE)
    notes.push(`Os ${file.byteLength - FRLG_SAVE_SIZE} bytes extras que o emulador acrescentou foram descartados.`)
  }

  const slot = findLatestSlot(bytes)
  if (!slot) {
    throw new Gen3SaveError('Esse arquivo não é um save de Pokémon da terceira geração (ou o jogo nunca foi salvo nele).')
  }

  const gameCode = new DataView(bytes).getUint32(slot.sections.get(0)! + GAME_CODE_OFFSET, true)
  if (gameCode !== FRLG_GAME_CODE) {
    throw new Gen3SaveError('Esse save é de Ruby, Sapphire ou Emerald. Aqui só cabem saves de FireRed e LeafGreen.')
  }

  const save = readGen3Save(bytes)

  return {
    bytes,
    summary: {
      playerName: decodeText(save.playerName),
      trainerId: save.trainerId & 0xFFFF,
      badges: save.badges.filter(Boolean).length,
      pokemon: save.pokemon.length
    },
    notes
  }
}

/** Offers bytes to the player as a file download. */
export function downloadFile (bytes: ArrayBuffer, fileName: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
