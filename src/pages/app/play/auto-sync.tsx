import { useAutoSync, type UseAutoSyncOptions } from './use-auto-sync.ts'

// The switch for syncing shortly after each in-game save.
export function AutoSync (props: UseAutoSyncOptions) {
  const { isOn, setChoice } = useAutoSync(props)

  return (
    <label
      title='Sincroniza em até 20 segundos depois de você salvar no jogo, enquanto ele estiver aberto.'
      className='flex w-fit items-center gap-2 text-sm'
    >
      <input type='checkbox' checked={isOn} onChange={(event) => setChoice(event.target.checked)} className='size-4 accent-primary' />
      Sincronizar sozinho ao salvar no jogo
    </label>
  )
}
