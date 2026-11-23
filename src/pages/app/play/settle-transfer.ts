import { toast } from 'sonner'
import { settlePendingTransfer, TransferSettleError } from '@/lib/gen3/transfer-journal.ts'

/**
 * Settles a transfer cut short earlier against this save, telling the player what was put
 * back. Returns true when something changed on PokeHub. A network failure is thrown, so the
 * operation that read the save fails too and the note stays for next time.
 */
export async function settleTransfer (save: ArrayBuffer): Promise<boolean> {
  try {
    const settled = await settlePendingTransfer(save)
    if (!settled || settled.fixed === 0) return false

    toast.info(settled.kind === 'withdraw'
      ? `${settled.fixed} Pokémon de uma transferência interrompida continuam no seu PC do jogo, e não no hub.`
      : `${settled.fixed} Pokémon de uma entrega interrompida voltaram para a fila: use "Colocar no meu PC".`)
    return true
  } catch (error) {
    if (!(error instanceof TransferSettleError)) throw error

    toast.error(error.message)
    return true
  }
}
