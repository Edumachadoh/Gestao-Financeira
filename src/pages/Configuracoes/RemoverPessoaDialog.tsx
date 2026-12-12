import { useState } from 'react'
import { Button, Dialog } from '../../components/ui'
import { removerPessoa } from '../../services/provisorio'
import type { Membro } from '../../types'

interface RemoverPessoaDialogProps {
  /** Pessoa a remover; null = janela fechada. */
  pessoa: Membro | null
  onClose: () => void
  onRemovida: (pessoa: Membro) => void
}

/** Confirma a remoção dizendo o que acontece com as contas, que é a dúvida natural. */
export function RemoverPessoaDialog({ pessoa, onClose, onRemovida }: RemoverPessoaDialogProps) {
  const [removendo, setRemovendo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function fechar() {
    setErro(null)
    onClose()
  }

  async function remover() {
    if (!pessoa) return
    setRemovendo(true)
    try {
      await removerPessoa(pessoa.id)
      onRemovida(pessoa)
      fechar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível remover. Tente de novo.')
    } finally {
      setRemovendo(false)
    }
  }

  return (
    <Dialog open={pessoa !== null} onClose={fechar} title={`Remover ${pessoa?.nome ?? ''} da casa?`}>
      <div className="flex flex-col gap-4">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>{pessoa?.nome} perde o acesso às contas da casa.</li>
          <li>
            As contas no nome de {pessoa?.nome} continuam no nome dela, aparecendo como “{pessoa?.nome} (saiu)”.
            O histórico de quem pagou o quê não muda.
          </li>
          <li>Se precisar, dá para convidar de novo pelo mesmo e-mail.</li>
        </ul>
        {erro && (
          <p role="alert" className="text-sm font-medium text-atraso">
            {erro}
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
          <Button data-autofocus variant="secundario" onClick={fechar}>
            Cancelar
          </Button>
          <Button variant="perigo" onClick={remover} disabled={removendo} aria-busy={removendo || undefined}>
            {removendo ? 'Removendo…' : 'Remover da casa'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
