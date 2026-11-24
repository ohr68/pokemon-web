import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

// Past this many pixels down the page, the button shows up.
const SHOW_AFTER = 400

// A round button in the corner that goes back to the top of the page, shown once the player
// has scrolled down a bit.
export function BackToTop () {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const update = () => setIsVisible(window.scrollY > SHOW_AFTER)

    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  function handleClick () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <button
      type='button'
      aria-label='Voltar ao topo'
      title='Voltar ao topo'
      onClick={handleClick}
      tabIndex={isVisible ? 0 : -1}
      aria-hidden={!isVisible}
      className={cn(
        'fixed bottom-4 right-4 z-40 flex size-11 items-center justify-center rounded-full border bg-background/90 text-foreground shadow-lg backdrop-blur transition-all sm:bottom-6 sm:right-6',
        'hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      )}
    >
      <ArrowUp className='size-5' />
    </button>
  )
}
