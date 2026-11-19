import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'

export interface TrainerCodeProps {
  code: string
}

// The code friends type on the Trocas page to find this trainer.
export function TrainerCode ({ code }: TrainerCodeProps) {
  async function copy () {
    try {
      await navigator.clipboard.writeText(code)
      toast.success('Trainer code copied')
    } catch {
      toast.error('Could not copy the code')
    }
  }

  return (
    <div className='flex items-center gap-2 text-sm text-muted-foreground'>
      <span>Trainer code</span>
      <span className='rounded-md bg-muted px-2 py-1 font-mono font-semibold tracking-widest text-foreground'>{code}</span>
      <Button variant='ghost' size='icon' onClick={copy} aria-label='Copy trainer code'>
        <Copy className='size-4' />
      </Button>
    </div>
  )
}
