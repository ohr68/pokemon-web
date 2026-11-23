import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { motion, MotionConfig } from 'motion/react'
import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import { Input } from '@/components/ui/input.tsx'
import { matchesSearch } from '@/lib/search-name.ts'
import { cn } from '@/lib/utils.ts'

const ROW_HEIGHT = 76
const OFFSETS = [-2, -1, 0, 1, 2]
const WHEEL_STEP = 40
const PAGE_STEP = 10

export interface VerticalCarouselPickerProps<T> {
  label: string
  searchPlaceholder: string
  items: T[]
  value: number
  isLoading?: boolean
  getId: (item: T) => number
  getName: (item: T) => string
  getDetail?: (item: T) => string
  renderImage: (item: T) => ReactNode
  onChange: (id: number) => void
}

// Picks one entry from a long list by its picture: scroll, drag, use the arrows or keyboard, or
// narrow it down by name. Only the five visible rows are drawn, however long the list is.
export function VerticalCarouselPicker<T> ({
  label,
  searchPlaceholder,
  items,
  value,
  isLoading = false,
  getId,
  getName,
  getDetail,
  renderImage,
  onChange
}: VerticalCarouselPickerProps<T>) {
  const [search, setSearch] = useState('')
  const wheel = useRef<HTMLDivElement>(null)
  const wheelDelta = useRef(0)
  const drag = useRef<{ y: number, moved: boolean } | null>(null)

  const matches = items.filter((item) => matchesSearch(search, getName(item), getId(item)))
  const foundAt = matches.findIndex((item) => getId(item) === value)
  const index = Math.max(foundAt, 0)
  const firstMatch = matches.length > 0 ? getId(matches[0]) : null
  const selected = items.find((item) => getId(item) === value)

  // A search that leaves the selection out moves it to the first result.
  useEffect(() => {
    if (foundAt < 0 && firstMatch !== null) onChange(firstMatch)
  }, [foundAt, firstMatch, onChange])

  function moveTo (next: number) {
    const target = matches[Math.min(Math.max(next, 0), matches.length - 1)]
    if (target) onChange(getId(target))
  }

  const step = useRef({ index, count: matches.length, moveTo })

  useEffect(() => {
    step.current = { index, count: matches.length, moveTo }
  })

  // Not a React handler: stopping the page from scrolling needs a non-passive listener.
  useEffect(() => {
    const element = wheel.current
    if (!element) return

    function handleWheel (event: WheelEvent) {
      const { index: at, count, moveTo: move } = step.current
      const direction = Math.sign(event.deltaY)
      const canMove = direction > 0 ? at < count - 1 : at > 0

      // At either end the page scrolls as usual.
      if (!canMove) return

      event.preventDefault()
      wheelDelta.current += event.deltaY

      if (Math.abs(wheelDelta.current) >= WHEEL_STEP) {
        wheelDelta.current = 0
        move(at + direction)
      }
    }

    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [])

  function handleKeyDown (event: KeyboardEvent) {
    const targets: Record<string, number> = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      PageUp: index - PAGE_STEP,
      PageDown: index + PAGE_STEP
    }

    if (event.key in targets) {
      event.preventDefault()
      moveTo(targets[event.key])
    } else if (event.key === 'Enter') {
      // Choosing here must not submit the form around the picker.
      event.preventDefault()
    }
  }

  function handlePointerMove (event: PointerEvent) {
    if (!drag.current) return

    const distance = event.clientY - drag.current.y
    if (Math.abs(distance) < ROW_HEIGHT * 0.6) return

    drag.current = { y: event.clientY, moved: true }
    moveTo(index + (distance < 0 ? 1 : -1))
  }

  const optionId = (id: number) => `${label}-option-${id}`

  return (
    <MotionConfig reducedMotion='user'>
      <div className='flex w-full min-w-0 flex-col gap-2 sm:w-64 sm:shrink-0'>
        <div className='relative'>
          <Search className='pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            type='search'
            aria-label={`Buscar ${label}`}
            placeholder={searchPlaceholder}
            value={search}
            className='pl-8'
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <div className='relative overflow-hidden rounded-xl border bg-muted/20' style={{ height: ROW_HEIGHT * OFFSETS.length }}>
          <div
            ref={wheel}
            role='listbox'
            tabIndex={0}
            aria-label={label}
            aria-activedescendant={matches[index] ? optionId(getId(matches[index])) : undefined}
            onKeyDown={handleKeyDown}
            onPointerDown={(event) => { drag.current = { y: event.clientY, moved: false } }}
            onPointerMove={handlePointerMove}
            onPointerUp={() => { setTimeout(() => { drag.current = null }, 0) }}
            onPointerCancel={() => { drag.current = null }}
            onPointerLeave={() => { drag.current = null }}
            onClickCapture={(event) => {
              if (drag.current?.moved) {
                event.preventDefault()
                event.stopPropagation()
              }
            }}
            className='absolute inset-0 cursor-grab touch-pan-x select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:cursor-grabbing'
          >
            <div
              aria-hidden
              className='pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 rounded-lg border border-primary bg-primary/10'
              style={{ height: ROW_HEIGHT - 4 }}
            />

            {OFFSETS.map((offset) => {
              const item = matches[index + offset]
              if (!item) return null

              const id = getId(item)
              const distance = Math.abs(offset)

              return (
                <motion.button
                  key={id}
                  id={optionId(id)}
                  type='button'
                  role='option'
                  tabIndex={-1}
                  aria-selected={offset === 0}
                  onClick={() => onChange(id)}
                  initial={{ y: offset * ROW_HEIGHT + Math.sign(offset) * ROW_HEIGHT, opacity: 0, scale: 0.6 }}
                  animate={{ y: offset * ROW_HEIGHT, opacity: 1 - distance * 0.32, scale: 1 - distance * 0.12 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                  className='absolute inset-x-2 top-1/2 flex items-center gap-2 px-1.5 text-left'
                  style={{ height: ROW_HEIGHT, marginTop: -ROW_HEIGHT / 2 }}
                >
                  <span className='flex size-14 shrink-0 items-center justify-center'>{renderImage(item)}</span>
                  <span className='flex min-w-0 flex-col'>
                    <span className={cn('truncate text-sm', offset === 0 ? 'font-semibold' : 'font-medium')}>{getName(item)}</span>
                    {getDetail && <span className='truncate text-xs text-muted-foreground'>{getDetail(item)}</span>}
                  </span>
                </motion.button>
              )
            })}

            {isLoading && <p className='absolute inset-0 flex items-center justify-center text-sm text-muted-foreground'>Carregando...</p>}
            {!isLoading && matches.length === 0 && (
              <p className='absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted-foreground'>Nada encontrado.</p>
            )}
          </div>

          <button
            type='button'
            aria-label='Anterior'
            disabled={index === 0}
            onClick={() => moveTo(index - 1)}
            className='absolute right-1 top-1 z-10 rounded-md bg-background/80 p-1 text-muted-foreground hover:text-foreground disabled:opacity-30'
          >
            <ChevronUp className='size-4' />
          </button>
          <button
            type='button'
            aria-label='Próximo'
            disabled={index >= matches.length - 1}
            onClick={() => moveTo(index + 1)}
            className='absolute bottom-1 right-1 z-10 rounded-md bg-background/80 p-1 text-muted-foreground hover:text-foreground disabled:opacity-30'
          >
            <ChevronDown className='size-4' />
          </button>
        </div>

        <p className='truncate text-xs text-muted-foreground' aria-live='polite'>
          {matches.length > 0
            ? `${index + 1} de ${matches.length}`
            : selected ? `Selecionado: ${getName(selected)}` : ''}
        </p>
      </div>
    </MotionConfig>
  )
}
