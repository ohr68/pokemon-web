import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Spinner } from '@/components/ui/spinner.tsx'

export interface GbaEmulatorHandle {
  // The game's current save file, as the game last wrote it.
  getSave: () => Promise<ArrayBuffer>
}

export interface GbaEmulatorProps {
  rom: ArrayBuffer
  // Keeps the in-game save tied to this ROM across visits.
  gameName: string
  ref?: Ref<GbaEmulatorHandle>
}

interface EmulatorMessage {
  source: 'pokehub-emulator'
  type: 'ready' | 'loaded' | 'started' | 'error' | 'save'
  message?: string
  requestId?: string
  bytes?: ArrayBuffer
  error?: string
}

// EmulatorJS runs inside its own page (public/emulator) so its globals stay out of the app
// and leaving this page fully stops it. The ROM bytes are handed over with postMessage.
export function GbaEmulator ({ rom, gameName, ref }: GbaEmulatorProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [status, setStatus] = useState<'loading' | 'loaded' | 'running' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)

  // A copy, so the stored ROM stays usable if the emulator restarts. Sent both when the
  // emulator page says it's ready and when the iframe finishes loading, in case the ready
  // message came before this component was listening; the emulator ignores a second copy.
  const sendRom = () => {
    frame.current?.contentWindow?.postMessage({ type: 'load', rom: rom.slice(0), gameName }, window.location.origin)
  }

  // Asks the emulator page for its save and waits for the matching answer.
  useImperativeHandle(ref, () => ({
    getSave: () => new Promise<ArrayBuffer>((resolve, reject) => {
      const requestId = crypto.randomUUID()

      const onAnswer = (event: MessageEvent<EmulatorMessage>) => {
        if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
        if (event.data?.type !== 'save' || event.data.requestId !== requestId) return

        window.removeEventListener('message', onAnswer)

        if (event.data.bytes) {
          resolve(event.data.bytes)
        } else {
          reject(new Error(event.data.error ?? 'Could not read the save.'))
        }
      }

      window.addEventListener('message', onAnswer)
      frame.current?.contentWindow?.postMessage({ type: 'getSave', requestId }, window.location.origin)
    })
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
        setStatus('running')
      } else if (event.data.type === 'error') {
        setStatus('error')
        setError(event.data.message ?? 'The emulator stopped.')
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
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
