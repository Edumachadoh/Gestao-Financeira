import { useState, type SubmitEvent } from 'react'
import { Button, Dialog, Input, Switch } from '../../components/ui'
import { MAX_NOME_CATEGORIA, validarNovaCategoria } from '../../lib/categorias'
import type { CategoriaPersonalizada } from '../../types'
import { criarCategoria } from '../../services/provisorio'

interface NovaCategoriaDialogProps {
  open: boolean
  onClose: () => void
  existentes: CategoriaPersonalizada[]
  onCriada: (categoria: CategoriaPersonalizada) => void
}

export function NovaCategoriaDialog({ open, onClose, existentes, onCriada }: NovaCategoriaDialogProps) {
  const [nome, setNome] = useState('')
  const [recorrente, setRecorrente] = useState(false)
  const [erro, setErro] = useState<string | undefined>()
  const [salvando, setSalvando] = useState(false)

  function fechar() {
    // Limpa ao fechar: na próxima vez a janela abre vazia.
    setNome('')
    setRecorrente(false)
    setErro(undefined)
    onClose()
  }

  async function criar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (salvando) return
    const r = validarNovaCategoria(nome, existentes)
    if (!r.ok) {
      setErro(r.erro)
      return
    }
    setSalvando(true)
    try {
      onCriada(await criarCategoria(r.nome, recorrente))
      fechar()
    } catch {
      setErro('Não foi possível criar a categoria. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onClose={fechar} title="Nova categoria">
      <form onSubmit={criar} noValidate className="flex flex-col gap-4">
        <Input
          label="Nome da categoria"
          hint="Ex.: Academia, Escola das crianças, Pet"
          // Foco direto no nome ao abrir: a pessoa abriu a janela para digitar.
          data-autofocus
          autoComplete="off"
          autoCapitalize="sentences"
          maxLength={MAX_NOME_CATEGORIA}
          value={nome}
          onChange={(e) => {
            setNome(e.target.value)
            setErro(undefined)
          }}
          error={erro}
        />
        <Switch
          label="Costuma repetir todo mês"
          descricao="Deixa o “Repete todo mês” já ligado quando escolher esta categoria."
          checked={recorrente}
          onChange={setRecorrente}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secundario" onClick={fechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando} aria-busy={salvando || undefined}>
            {salvando ? 'Criando…' : 'Criar categoria'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
