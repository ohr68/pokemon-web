// Moves Pokémon between a Gen 3 game's save and the PokeHub hub, like Pokémon HOME:
// - deliveries: Pokémon moved into the game's save on PokeHub are written into free PC box
//   slots of the game's own save;
// - withdrawals: Pokémon the player picks from the PC boxes leave the game's save for the hub.
// Both return the changed save; the caller loads it into the game, then calls finishTransfer.
// Until then the transfer stays noted in this browser (transfer-journal.ts), so one cut short
// is settled the next time the save is read.

import type { GameConnection } from '@/lib/game-connection.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'
import { ensureWritable, isFromOtherGame, originGameOf, readGameSave } from './save-games.ts'
import { catchKeyFor, levelFromExperience, nicknameFor, recordCatch, type Gen3Data, type Gen3Species } from './save-sync.ts'
import { encodePk3, PALLET_TOWN, personalityFor, randomIvs, type Pk3Move } from './pk3.ts'
import { BOX_POKEMON_SIZE, Gen3SaveError, type Gen3Pokemon, type Gen3Save } from './save-reader.ts'
import { boxPosition, Gen3SaveWriter } from './save-writer.ts'
import { beginTransfer, finishTransfer } from './transfer-journal.ts'
import { isAxiosError } from 'axios'

export interface AwaitingDelivery {
  id: string
  speciesId: number
  speciesName: string
  nickname: string | null
  level: number
  isShiny: boolean
  isOriginalTrainer: boolean
  originalTrainerId: string
  originalTrainerName: string
  gameDataFormat: string | null
  // Base64: the Pokémon as a game stored it before, if it was in one.
  gameData: string | null
}

// Where it landed, as the game's PC shows it.
export interface DeliveredPokemon extends AwaitingDelivery {
  box: number
  slot: number
}

export interface DeliveryResult {
  save: ArrayBuffer
  delivered: DeliveredPokemon[]
  // Species the game doesn't have (after #386), or no free PC slot left.
  notDelivered: Array<{ pokemon: AwaitingDelivery, reason: string }>
}

// A Pokémon's starting friendship in most species; the catalog doesn't carry it yet.
const BASE_FRIENDSHIP = 70
// Gen 3 games know moves up to #354.
const LAST_GEN3_MOVE = 354
const TACKLE: Pk3Move = { id: 33, pp: 35 }
const PK3 = 'pk3'

export function getAwaitingDelivery (game: GameConnection): Promise<AwaitingDelivery[]> {
  return game.api.get<AwaitingDelivery[]>('game/save/deliveries').then((r) => r.data)
}

export function getGen3Data (): Promise<Gen3Data> {
  return pokehubApi.get<Gen3Data>('pokedex/species/gen3').then((r) => r.data)
}

/**
 * Writes every Pokémon waiting for the game into free PC slots and records them as delivered
 * on PokeHub. Nothing is recorded when nothing could be written.
 */
export async function deliverToGame (game: GameConnection, saveFile: ArrayBuffer): Promise<DeliveryResult> {
  ensureWritable(game.slug)
  const save = readGameSave(game.slug, saveFile)
  const [waiting, gen3] = await Promise.all([getAwaitingDelivery(game), getGen3Data()])

  const writer = new Gen3SaveWriter(saveFile)
  const free = writer.freeSlots()
  const speciesById = new Map(gen3.species.map((s) => [s.speciesId, s]))
  const ppByMove = new Map(gen3.moves.map((m) => [m.id, m.pp]))

  const delivered: Array<{ pokemon: AwaitingDelivery, catchKey: string, slot: number }> = []
  const notDelivered: DeliveryResult['notDelivered'] = []

  for (const pokemon of waiting) {
    const species = speciesById.get(pokemon.speciesId)

    if (!species) {
      notDelivered.push({ pokemon, reason: `o ${game.name} não tem essa espécie` })
      continue
    }

    const slot = free.shift()
    if (slot === undefined) {
      notDelivered.push({ pokemon, reason: 'não há espaço livre nas caixas do PC' })
      continue
    }

    const bytes = storedPk3(pokemon) ?? newPk3(game, pokemon, species, save, gen3.growthRates, ppByMove)
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

    writer.setSlot(slot, bytes)
    delivered.push({
      pokemon,
      slot,
      catchKey: catchKeyFor({ personality: view.getUint32(0, true), originalTrainerId: view.getUint32(4, true) })
    })
  }

  if (delivered.length > 0) {
    beginTransfer(game, save, {
      kind: 'deliver',
      deliveries: delivered.map((d) => ({ pokemonId: d.pokemon.id, catchKey: d.catchKey }))
    })

    await recordTransfer(game, save, game.api.post('game/save/deliveries', {
      deliveries: delivered.map((d) => ({ pokemonId: d.pokemon.id, catchKey: d.catchKey }))
    }))
  }

  return {
    save: writer.toArrayBuffer(),
    delivered: delivered.map((d) => ({ ...d.pokemon, ...boxPosition(d.slot) })),
    notDelivered
  }
}

/**
 * Takes these PC box Pokémon (by catch key) out of the save and moves them to the hub on
 * PokeHub, keeping their exact bytes so they come back identical.
 */
export async function withdrawFromGame (game: GameConnection, saveFile: ArrayBuffer, catchKeys: string[]): Promise<ArrayBuffer> {
  ensureWritable(game.slug)
  const save = readGameSave(game.slug, saveFile)
  const gen3 = await getGen3Data()
  const speciesByIndex = new Map(gen3.species.map((s) => [s.gen3Index, s]))

  const chosen = catchKeys.map((catchKey) => {
    const pokemon = boxPokemon(save).find((p) => catchKeyFor(p) === catchKey)
    const species = pokemon && speciesByIndex.get(pokemon.gen3Species)
    if (!pokemon || !species) throw new Gen3SaveError('A chosen Pokémon is no longer in the PC boxes. Read the save again.')

    return { pokemon, species, level: levelFromExperience(pokemon.experience, gen3.growthRates[species.growthRate ?? '']) }
  })

  // PokeHub must know each Pokémon before it can leave the game: recording the catch again is
  // harmless (same catch key, same Pokémon) and covers ones caught since the last sync. One
  // from another game that PokeHub never moved here can't leave through this game.
  for (const { pokemon, species, level } of chosen) {
    const id = await recordCatch(game, {
      speciesId: species.speciesId,
      level,
      isShiny: pokemon.isShiny,
      catchKey: catchKeyFor(pokemon),
      nickname: nicknameFor(pokemon, species.name),
      fromOtherGame: isFromOtherGame(game.slug, pokemon)
    })

    if (id === null) {
      throw new Gen3SaveError(`${nicknameFor(pokemon, species.name) ?? speciesDisplayName(species.name)} foi capturado em outro jogo e não pode ir para o hub pelo ${game.name}.`)
    }
  }

  beginTransfer(game, save, { kind: 'withdraw', catchKeys })

  await recordTransfer(game, save, game.api.post('game/save/withdrawals', {
    withdrawals: chosen.map(({ pokemon, species, level }) => ({
      catchKey: catchKeyFor(pokemon),
      speciesId: species.speciesId,
      level,
      nickname: nicknameFor(pokemon, species.name),
      dataFormat: PK3,
      data: toBase64(pokemon.raw)
    }))
  }))

  const writer = new Gen3SaveWriter(saveFile)
  for (const { pokemon } of chosen) writer.setSlot(pokemon.boxSlot!, null)

  return writer.toArrayBuffer()
}

// PokeHub records all of a transfer or none of it, so one it refused (4xx) changed nothing and
// needs no settling. Without an answer, or on a server error, it may have been recorded.
async function recordTransfer<T> (game: GameConnection, save: Gen3Save, request: Promise<T>): Promise<T> {
  try {
    return await request
  } catch (error) {
    if (isAxiosError(error) && error.response && error.response.status < 500) finishTransfer(game, save)
    throw error
  }
}

/** Box Pokémon in the save, in PC order. */
export function boxPokemon (save: Gen3Save): Gen3Pokemon[] {
  return save.pokemon.filter((p) => p.location === 'box').sort((a, b) => a.boxSlot! - b.boxSlot!)
}

// A Pokémon that was in a Gen 3 game before comes back exactly as it left.
function storedPk3 (pokemon: AwaitingDelivery): Uint8Array | null {
  if (pokemon.gameDataFormat !== PK3 || !pokemon.gameData) return null

  const bytes = fromBase64(pokemon.gameData)
  return bytes.length === BOX_POKEMON_SIZE ? bytes : null
}

function newPk3 (
  game: GameConnection,
  pokemon: AwaitingDelivery,
  species: Gen3Species,
  save: Gen3Save,
  growthRates: Record<string, number[]>,
  ppByMove: Map<number, number>
): Uint8Array {
  // As the player's own Pokémon when they are its original trainer; otherwise from a
  // trainer of its own, so the game treats it as traded.
  const originalTrainerId = pokemon.isOriginalTrainer
    ? save.trainerId
    : foreignTrainerId(pokemon.originalTrainerId, save.trainerId)

  return encodePk3({
    personality: personalityFor(originalTrainerId, pokemon.isShiny),
    originalTrainerId,
    originalTrainerName: pokemon.isOriginalTrainer ? save.playerName : pokemon.originalTrainerName.toUpperCase(),
    originalTrainerIsFemale: pokemon.isOriginalTrainer && save.playerIsFemale,
    nickname: pokemon.nickname ?? speciesDisplayName(species.name),
    gen3Species: species.gen3Index,
    experience: growthRates[species.growthRate ?? '']?.[pokemon.level - 1] ?? 0,
    friendship: BASE_FRIENDSHIP,
    moves: movesAtLevel(species, pokemon.level, ppByMove),
    ivs: randomIvs(),
    metLevel: pokemon.level,
    metLocation: PALLET_TOWN,
    // Met in this game, so syncing it here counts it as this game's.
    originGame: originGameOf(game.slug)
  })
}

/** The last four moves the species learned by this level, like a wild Pokémon of that level. */
export function movesAtLevel (species: Gen3Species, level: number, ppByMove: Map<number, number>): Pk3Move[] {
  const known: number[] = []

  for (const move of species.levelUpMoves) {
    if (move.level > level || move.moveId > LAST_GEN3_MOVE || known.includes(move.moveId)) continue
    known.push(move.moveId)
  }

  const moves = known.slice(-4).map((id) => ({ id, pp: ppByMove.get(id) ?? 0 }))
  return moves.length > 0 ? moves : [TACKLE]
}

// The game names a Pokémon without a nickname after its species, in capitals.
const SPECIAL_NAMES: Record<string, string> = {
  'nidoran-f': 'NIDORAN♀',
  'nidoran-m': 'NIDORAN♂',
  'mr-mime': 'MR. MIME',
  farfetchd: "FARFETCH'D",
  'ho-oh': 'HO-OH'
}

export function speciesDisplayName (name: string): string {
  return SPECIAL_NAMES[name] ?? name.replace(/-/g, ' ').toUpperCase()
}

// The same PokeHub trainer always gets the same trainer and secret id, never the player's.
function foreignTrainerId (pokehubTrainerId: string, playerTrainerId: number): number {
  let hash = 0x811C9DC5
  for (const char of pokehubTrainerId) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0

  return hash === playerTrainerId ? (hash ^ 1) >>> 0 : hash
}

function toBase64 (bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

function fromBase64 (text: string): Uint8Array {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
}
