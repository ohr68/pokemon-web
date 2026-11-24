import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'

// How long typing has to pause before the list follows.
const DELAY_MS = 300

export interface PokedexSearchProps {
  value: string
  onChange: (text: string) => void
}

// Finds a Pokémon by part of its name or by its number.
export function PokedexSearch ({ value, onChange }: PokedexSearchProps) {
  const [text, setText] = useState(value)

  // The address changed elsewhere (going back, say): show what it holds.
  useEffect(() => { setText(value) }, [value])

  useEffect(() => {
    if (text === value) return

    const timer = setTimeout(() => onChange(text), DELAY_MS)
    return () => clearTimeout(timer)
  }, [text, value, onChange])

  return (
    <label className='relative flex w-full items-center sm:w-64'>
      <span className='sr-only'>Buscar Pokémon por nome ou número</span>
      <Search className='pointer-events-none absolute left-2.5 size-4 text-muted-foreground' />
      <input
        type='search'
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder='Nome ou número'
        enterKeyHint='search'
        autoComplete='off'
        className='h-9 w-full rounded-md border border-input bg-background pl-8 pr-8 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden'
      />
      {text !== '' && (
        <button
          type='button'
          aria-label='Limpar busca'
          onClick={() => { setText(''); onChange('') }}
          className='absolute right-2 text-muted-foreground hover:text-foreground'
        >
          <X className='size-4' />
        </button>
      )}
    </label>
  )
}
