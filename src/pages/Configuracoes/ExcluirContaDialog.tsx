import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Dialog } from '../../components/ui'
import { excluirMinhaConta } from '../../services/provisorio'

interface ExcluirContaDialogProps {
  open: boolean
  onClose: () => void
  /** Regra já conferida pela tela (lib/permissoes); se houver motivo, a exclusão nem é oferecida. */
  bloqueio: string | null
}

/**
 * Confirmação de exclusão. Ação sem volta, então: diz exatamente o que acontece, o botão
 * de cancelar vem primeiro (e recebe o foco), e o botão de excluir diz o que faz.
 */
export function ExcluirContaDialog({ open, onClose, bloqueio }: ExcluirContaDialogProps) {
  const navigate = useNavigate()
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function fechar() {
    setErro(null)
    onClose()
  }

  async function excluir() {
    setExcluindo(true)
    try {
      await excluirMinhaConta()
      navigate('/login', { replace: true })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível excluir. Tente de novo.')
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <Dialog open={open} onClose={fechar} title="Excluir minha conta">
      <div className="flex flex-col gap-4">
        {bloqueio ? (
          <>
            <p>{bloqueio}</p>
            <Button data-autofocus onClick={fechar}>
              Entendi
            </Button>
          </>
        ) : (
          <>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>Você sai da casa e não consegue mais entrar com este e-mail.</li>
              <li>Seus dados pessoais (nome, e-mail, preferências) são apagados.</li>
              {/* Diferente de "remover da casa" (o nome fica, com "(saiu)"): aqui a própria pessoa
                  pede para apagar os dados dela, então o nome é trocado por um texto genérico. */}
              <li>As contas da casa continuam lá para as outras pessoas, com “Pessoa que saiu” no lugar do seu nome.</li>
            </ul>
            <p className="text-sm text-texto-sec">Se quiser guardar uma cópia, baixe seus dados (PDF ou planilha) antes.</p>
            {erro && (
              <p role="alert" className="text-sm font-medium text-atraso">
                {erro}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
              <Button data-autofocus variant="secundario" onClick={fechar}>
                Cancelar
              </Button>
              <Button variant="perigo" onClick={excluir} disabled={excluindo} aria-busy={excluindo || undefined}>
                {excluindo ? 'Excluindo…' : 'Excluir minha conta'}
              </Button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}
