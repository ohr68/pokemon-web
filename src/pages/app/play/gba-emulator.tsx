import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Spinner } from '@/components/ui/spinner.tsx'

export interface GbaEmulatorHandle {
  // Starts the game if it isn't running yet, as if the player pressed Start Game. Call it
  // straight from a click: browsers only allow the game's sound after one.
  start: () => Promise<void>
  // The game's current save file, as the game last wrote it.
  getSave: () => Promise<ArrayBuffer>
  // Replaces the game's save and restarts the game from it.
  restoreSave: (bytes: ArrayBuffer) => Promise<void>
}

export interface GbaEmulatorProps {
  rom: ArrayBuffer
  // Keeps the in-game save tied to this ROM across visits.
  gameName: string
  ref?: Ref<GbaEmulatorHandle>
}

interface EmulatorMessage {
  source: 'pokehub-emulator'
  type: 'ready' | 'loaded' | 'started' | 'error' | 'save' | 'restored'
  message?: string
  requestId?: string
  bytes?: ArrayBuffer
  error?: string
}

const START_TIMEOUT = 20_000

// EmulatorJS runs inside its own page (public/emulator) so its globals stay out of the app
// and leaving this page fully stops it. The ROM bytes are handed over with postMessage.
export function GbaEmulator ({ rom, gameName, ref }: GbaEmulatorProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [status, setStatus] = useState<'loading' | 'loaded' | 'running' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  // Read by the handle, which outlives renders.
  const isRunning = useRef(false)

  // A copy, so the stored ROM stays usable if the emulator restarts. Sent both when the
  // emulator page says it's ready and when the iframe finishes loading, in case the ready
  // message came before this component was listening; the emulator ignores a second copy.
  const sendRom = () => {
    frame.current?.contentWindow?.postMessage({ type: 'load', rom: rom.slice(0), gameName }, window.location.origin)
  }

  // Sends a request to the emulator page and waits for the answer with the same id.
  const ask = (request: Record<string, unknown>, answerType: EmulatorMessage['type']) =>
    new Promise<EmulatorMessage>((resolve, reject) => {
      const requestId = crypto.randomUUID()

      const onAnswer = (event: MessageEvent<EmulatorMessage>) => {
        if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
        if (event.data?.type !== answerType || event.data.requestId !== requestId) return

        window.removeEventListener('message', onAnswer)

        if (event.data.error) {
          reject(new Error(event.data.error))
        } else {
          resolve(event.data)
        }
      }

      window.addEventListener('message', onAnswer)
      frame.current?.contentWindow?.postMessage({ ...request, requestId }, window.location.origin)
    })

  useImperativeHandle(ref, () => ({
    start: () => {
      if (isRunning.current) return Promise.resolve()

      const button = frame.current?.contentDocument?.querySelector<HTMLElement>('.ejs_start_button')
      if (!button) return Promise.reject(new Error('The emulator is still loading. Try again in a moment.'))

      return new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          window.removeEventListener('message', onStarted)
          reject(new Error("The game didn't start. Press Start Game, then try again."))
        }, START_TIMEOUT)

        function onStarted (event: MessageEvent<EmulatorMessage>) {
          if (event.source !== frame.current?.contentWindow || event.data?.type !== 'started') return

          window.clearTimeout(timeout)
          window.removeEventListener('message', onStarted)
          resolve()
        }

        window.addEventListener('message', onStarted)
        // Same origin: the click reaches the emulator page directly, within the player's own click.
        button.click()
      })
    },
    getSave: async () => {
      const answer = await ask({ type: 'getSave' }, 'save')
      if (!answer.bytes) throw new Error('Could not read the save.')
      return answer.bytes
    },
    restoreSave: async (bytes) => {
      await ask({ type: 'restoreSave', bytes }, 'restored')
    }
  }), [])

  useEffect(() => {
    function onMessage (event: MessageEvent<EmulatorMessage>) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      if (event.data?.source !== 'pokehub-emulator') return

      if (event.data.type === 'ready') {
        sendRom()
      } else if (event.data.type === 'loaded') {
        // The emulator shows its Start button; the player's click on it allows sound.
        setStatus('loaded')
      } else if (event.data.type === 'started') {
        isRunning.current = true
        setStatus('running')
      } else if (event.data.type === 'error') {
        setStatus('error')
        setError(event.data.message ?? 'The emulator stopped.')
      }
    }

    window.addEventListener('message', onMessage)

    // The emulator page is same-origin, so its save can be flushed directly and synchronously
    // before React removes the iframe (leaving the page, changing ROM).
    const emulatorWindow = frame.current?.contentWindow as (Window & { flushSave?: () => void }) | null | undefined

    return () => {
      window.removeEventListener('message', onMessage)
      emulatorWindow?.flushSave?.()
    }
  }, [rom, gameName])

  return (
    <div className='relative w-full overflow-hidden rounded-xl border bg-black' style={{ aspectRatio: '3 / 2' }}>
      <iframe
        ref={frame}
        src='/emulator/index.html'
        title='GBA emulator'
        onLoad={sendRom}
        className='absolute inset-0 size-full'
        allow='gamepad; fullscreen; autoplay'
      />
      {status === 'loading' && (
        <div className='pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white'>
          <Spinner className='size-3' /> Loading the emulator...
        </div>
      )}
      {status === 'error' && (
        <p className='absolute inset-x-0 bottom-3 text-center text-sm text-red-400'>{error}</p>
      )}
    </div>
  )
}
