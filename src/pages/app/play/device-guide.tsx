import { useGameConnection } from './game-connection-context.ts'

// How to move the save file to and from each kind of device.
export function DeviceGuide () {
  const game = useGameConnection()

  return (
    <details className='text-xs text-muted-foreground'>
      <summary className='cursor-pointer'>Como usar com cada aparelho</summary>
      <ul className='mt-2 flex list-disc flex-col gap-1.5 pl-5'>
        <li>
          <strong>Emuladores (mGBA, VisualBoyAdvance, myBoy, Pizza Boy, Delta):</strong> o save é o arquivo
          .sav com o mesmo nome da ROM, ao lado dela ou na pasta de saves. Exporte daqui e troque por ele; ou
          importe o .sav de lá.
        </li>
        <li>
          <strong>RetroArch:</strong> o save fica na pasta saves, como .srm com o nome da ROM. É o mesmo
          formato: renomeie de .sav para .srm (e vice-versa).
        </li>
        <li>
          <strong>Flash carts (EverDrive, EZ-Flash):</strong> os saves ficam no cartão SD (pasta SAVER ou
          SAVES), com o nome da ROM. Copie o .sav exportado para lá, ou importe o de lá.
        </li>
        <li>
          <strong>3DS (Virtual Console):</strong> o save fica numa área interna do console, assinada com as
          chaves dele, e só o GodMode9 tira e põe de volta.
          <ol className='mt-1 list-decimal pl-5'>
            <li>Abra o {game.name} no 3DS, salve e feche.</li>
            <li>
              No GodMode9, no drive <code>S:</code>, aperte A em <code>agbsave.bin</code> e escolha a opção de
              dump do save do GBA VC. O GodMode9 mostra onde gravou o arquivo no cartão.
            </li>
            <li>Abra o ftpd no 3DS, baixe esse arquivo no computador por FTP e importe aqui (com ou sem o cabeçalho do 3DS).</li>
            <li>
              Para levar de volta: exporte daqui, envie o .sav ao cartão pelo FTP, abra o jogo uma vez, copie o
              .sav no GodMode9 (ele vai para a área de transferência) e use a opção de inject em
              <code> agbsave.bin</code>.
            </li>
          </ol>
          Antes de injetar, guarde um dump do save atual. O drive <code>S:</code> é protegido porque mexer nele
          errado pode estragar o console. O jogo precisa ter sido instalado com save de 1024 kbit (128 KB).
        </li>
        <li>
          <strong>Cartucho original:</strong> precisa de um leitor USB (GBxCart RW, GB Operator) e o programa
          dele (FlashGBX, por exemplo) para ler o save como .sav e para gravar um .sav de volta.
        </li>
        <li>
          Salve dentro do jogo antes de exportar: estados rápidos (save states) não vão para o arquivo.
        </li>
      </ul>
    </details>
  )
}
