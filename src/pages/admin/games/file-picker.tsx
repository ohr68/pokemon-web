import { useRef, type ChangeEvent, type ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'

// A hidden file input behind a button.
export function FilePicker ({ accept, label, onFile, disabled, icon }: { accept: string, label: string, onFile: (file: File) => void, disabled?: boolean, icon?: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)

  function handleChange (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onFile(file)
  }

  return (
    <>
      <input ref={input} type='file' accept={accept} className='hidden' onChange={handleChange} />
      <Button type='button' variant='outline' size='sm' disabled={disabled} onClick={() => input.current?.click()}>
        {icon ?? <Upload className='size-4' />} {label}
      </Button>
    </>
  )
}
