import { useState } from 'react'
import { Power } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { turnGame, type ManagedGame } from '@/api/pokehub/games.ts'
import { failed } from './use-game.ts'

export function PowerButton ({ game, onChanged }: { game: ManagedGame, onChanged: () => void }) {
  const [isSaving, setIsSaving] = useState(false)

  async function toggle () {
    setIsSaving(true)
    try {
      await turnGame(game.id, !game.isActive)
      toast.success(game.isActive ? 'Jogo desligado: ele saiu da lista e ninguém consegue entrar nele.' : 'Jogo ligado.')
      await onChanged()
    } catch (error) {
      failed(error, 'Não foi possível mudar o jogo.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Button variant={game.isActive ? 'outline' : 'default'} onClick={toggle} disabled={isSaving}>
      <Power className='size-4' /> {game.isActive ? 'Desligar' : 'Ligar'}
    </Button>
  )
}
