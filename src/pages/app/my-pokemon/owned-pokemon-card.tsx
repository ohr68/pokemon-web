import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRightLeft, Check, Gamepad2, House, Pencil, Sparkles, X } from 'lucide-react'
import { toast } from 'sonner'
import type { OwnedPokemon, Save } from '@/@types/pokehub.ts'
import { movePokemon, releasePokemon, renamePokemon } from '@/api/pokehub/trainer.ts'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu.tsx'
import { PokemonArtBackdrop } from '@/components/pokemon/pokemon-art-backdrop.tsx'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import { BattleDataPanel } from './battle-data-panel.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'

// Same limit as the main-series games and the backend.
const MAX_NICKNAME_LENGTH = 12

export interface OwnedPokemonCardProps {
  pokemon: OwnedPokemon
  // The trainer's game saves, as places to move the Pokémon to.
  saves: Save[]
}

export function OwnedPokemonCard ({ pokemon, saves }: OwnedPokemonCardProps) {
  const queryClient = useQueryClient()
  const [isRenaming, setIsRenaming] = useState(false)
  const [nickname, setNickname] = useState(pokemon.nickname ?? '')
  const [confirmRelease, setConfirmRelease] = useState(false)

  const speciesName = camelCase(pokemon.speciesName)
  const types = [pokemon.primaryType, pokemon.secondaryType].filter((type): type is string => type !== null)

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pokehub', 'me'] })

  const rename = useMutation({
    mutationFn: renamePokemon,
    onSuccess: async () => {
      setIsRenaming(false)
      await refresh()
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not rename this Pokémon.')
  })

  const isInHub = pokemon.saveId === null

  const move = useMutation({
    mutationFn: movePokemon,
    onSuccess: async (_, { saveId }) => {
      const destination = saveId === null ? 'the hub' : saves.find((s) => s.id === saveId)?.gameName
      toast.success(`${pokemon.nickname ?? speciesName} moved to ${destination}.`)
      await refresh()
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not move this Pokémon.')
  })

  const release = useMutation({
    mutationFn: releasePokemon,
    onSuccess: async () => {
      toast.success(`${pokemon.nickname ?? speciesName} was released. Bye!`)
      await refresh()
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not release this Pokémon.')
  })

  return (
    <div className='flex flex-col overflow-hidden rounded-xl border bg-card'>
      <Link
        to={`/details/${pokemon.speciesName}`}
        className={cn(
          'relative isolate flex aspect-4/3 items-center justify-center overflow-hidden bg-gradient-to-b',
          getTypeStyle(pokemon.primaryType).gradient
        )}
      >
        <PokemonArtBackdrop types={types} />
        <img
          src={homeSprite(pokemon.speciesId, pokemon.isShiny)}
          alt={speciesName}
          loading='lazy'
          className='h-4/5 w-4/5 object-contain drop-shadow-lg'
        />
        <span className='absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold text-white'>
          {isInHub ? <House className='size-3' /> : <Gamepad2 className='size-3' />}
          {isInHub ? 'Hub' : pokemon.gameName}
          {pokemon.isAwaitingDelivery && ' · waiting'}
        </span>
        {pokemon.isShiny && (
          <span className='absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold text-yellow-300'>
            <Sparkles className='size-3' /> Shiny
          </span>
        )}
      </Link>

      <div className='flex flex-col gap-3 p-4'>
        {isRenaming
          ? (
            <form
              className='flex items-center gap-2'
              onSubmit={(event) => {
                event.preventDefault()
                rename.mutate({ pokemonId: pokemon.id, nickname: nickname.trim() || null })
              }}
            >
              <Input
                autoFocus
                value={nickname}
                maxLength={MAX_NICKNAME_LENGTH}
                placeholder={speciesName}
                onChange={(event) => setNickname(event.target.value)}
                aria-label='Nickname'
              />
              <Button type='submit' size='icon' disabled={rename.isPending} aria-label='Save nickname'>
                <Check className='size-4' />
              </Button>
              <Button type='button' size='icon' variant='ghost' onClick={() => setIsRenaming(false)} aria-label='Cancel'>
                <X className='size-4' />
              </Button>
            </form>
            )
          : (
            <div className='flex items-center justify-between gap-2'>
              <div className='flex min-w-0 flex-col'>
                <span className='truncate font-semibold'>{pokemon.nickname ?? speciesName}</span>
                {pokemon.nickname && <span className='text-xs text-muted-foreground'>{speciesName}</span>}
              </div>
              <Button size='icon' variant='ghost' onClick={() => setIsRenaming(true)} aria-label='Rename'>
                <Pencil className='size-4' />
              </Button>
            </div>
            )}

        <div className='flex flex-wrap items-center gap-y-1'>
          {types.map((type) => <PokemonTypeBadge key={type} type={type} />)}
        </div>

        <div className='flex items-center justify-between text-sm text-muted-foreground'>
          <span>Lv. <span className='font-semibold text-foreground'>{pokemon.level}</span></span>
          {/* The origin belongs to the original trainer; a received Pokémon reads as traded. */}
          <span>{pokemon.isOriginalTrainer ? pokemon.origin : 'Traded'}</span>
        </div>

        {pokemon.battleData && <BattleDataPanel json={pokemon.battleData} />}

        {/* Moves go hub to game or game to hub; between games, through the hub. */}
        {((!isInHub && !pokemon.isInsideGame) || (isInHub && saves.length > 0)) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' disabled={move.isPending}>
                <ArrowRightLeft className='size-4' /> Move
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Move {pokemon.nickname ?? speciesName} to</DropdownMenuLabel>
              {isInHub
                ? saves.map((save) => (
                  <DropdownMenuItem key={save.id} onClick={() => move.mutate({ pokemonId: pokemon.id, saveId: save.id })}>
                    <Gamepad2 className='size-4' /> {save.gameName}
                  </DropdownMenuItem>
                ))
                : (
                  <DropdownMenuItem onClick={() => move.mutate({ pokemonId: pokemon.id, saveId: null })}>
                    <House className='size-4' /> PokeHub hub
                  </DropdownMenuItem>
                  )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {!isInHub && (
          <p className='text-xs text-muted-foreground'>
            {pokemon.isAwaitingDelivery
              ? `Waiting to go into ${pokemon.gameName}: open the game to receive it, or move it back to the hub.`
              : `In ${pokemon.gameName}: release it there, or send it to the hub from inside the game to trade it.`}
          </p>
        )}

        {isInHub && confirmRelease
          ? (
            <div className='flex gap-2'>
              <Button
                variant='destructive'
                className='flex-1'
                disabled={release.isPending}
                onClick={() => release.mutate({ pokemonId: pokemon.id })}
              >
                Release for good
              </Button>
              <Button variant='outline' onClick={() => setConfirmRelease(false)}>Keep</Button>
            </div>
            )
          : isInHub && (
            <Button variant='outline' onClick={() => setConfirmRelease(true)}>Release</Button>
          )}
      </div>
    </div>
  )
}
