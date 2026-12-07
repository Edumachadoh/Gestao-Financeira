import { useState, type SubmitEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { TipoContaIcon } from '../../components/contas/TipoContaIcon'
import { Button, Dialog, IconButton, Input, Switch } from '../../components/ui'
import { MAX_NOME_CATEGORIA, validarNovaCategoria } from '../../lib/categorias'
import { LISTA_TIPOS, TIPOS_CONTA } from '../../lib/tiposConta'
import type { CategoriaPersonalizada, TipoConta } from '../../types'
import { excluirCategoria, renomearCategoria, salvarTiposOcultos } from '../../services/provisorio'

interface EditarCategoriasDialogProps {
  open: boolean
  onClose: () => void
  /** Lista completa, com as arquivadas (que não aparecem aqui). */
  categorias: CategoriaPersonalizada[]
  tiposOcultos: TipoConta[]
  onCategoriasChange: (categorias: CategoriaPersonalizada[]) => void
  onTiposOcultosChange: (tipos: TipoConta[]) => void
}

/**
 * Gerenciar categorias, para a grade não crescer demais:
 * - as criadas pela família: renomear e excluir (excluir = arquivar, ver CategoriaPersonalizada);
 * - as padrão: mostrar/esconder. Não dá para apagá-las porque os cálculos dependem delas.
 *
 * Trade-off: é uma janela, não uma tela própria, para não perder o que já foi digitado na
 * Nova conta. Quando existir a tela de Configurações, ela pode reaproveitar este componente.
 */
export function EditarCategoriasDialog({
  open,
  onClose,
  categorias,
  tiposOcultos,
  onCategoriasChange,
  onTiposOcultosChange,
}: EditarCategoriasDialogProps) {
  const ativas = categorias.filter((c) => !c.arquivada)
  // Só uma linha em edição ou em confirmação por vez: deixa claro onde a pessoa está mexendo.
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | undefined>()
  const [ocupado, setOcupado] = useState(false)

  function resetarLinha() {
    setEditandoId(null)
    setConfirmandoId(null)
    setNome('')
    setErro(undefined)
  }

  function fechar() {
    resetarLinha()
    onClose()
  }

  async function salvarNome(e: SubmitEvent<HTMLFormElement>, id: string) {
    e.preventDefault()
    if (ocupado) return
    const r = validarNovaCategoria(nome, categorias, id)
    if (!r.ok) {
      setErro(r.erro)
      return
    }
    setOcupado(true)
    try {
      await renomearCategoria(id, r.nome)
      onCategoriasChange(categorias.map((c) => (c.id === id ? { ...c, nome: r.nome } : c)))
      resetarLinha()
    } catch {
      setErro('Não foi possível renomear. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  async function excluir(id: string) {
    if (ocupado) return
    setOcupado(true)
    try {
      await excluirCategoria(id)
      onCategoriasChange(categorias.map((c) => (c.id === id ? { ...c, arquivada: true } : c)))
      resetarLinha()
    } finally {
      setOcupado(false)
    }
  }

  async function alternarTipo(tipo: TipoConta, visivel: boolean) {
    const nova = visivel ? tiposOcultos.filter((t) => t !== tipo) : [...tiposOcultos, tipo]
    // Atualiza a tela antes de salvar (otimista): o interruptor responde na hora.
    // Se falhar, volta ao estado anterior.
    onTiposOcultosChange(nova)
    try {
      await salvarTiposOcultos(nova)
    } catch {
      onTiposOcultosChange(tiposOcultos)
    }
  }

  return (
    <Dialog open={open} onClose={fechar} title="Editar categorias">
      <section aria-labelledby="cat-familia" className="flex flex-col gap-2">
        <h3 id="cat-familia" className="font-semibold">
          Criadas por vocês
        </h3>
        {ativas.length === 0 ? (
          <p className="text-sm text-texto-sec">Nenhuma ainda. Use “Nova categoria” para criar a sua.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-borda rounded-xl border border-borda">
            {ativas.map((c) => (
              <li key={c.id} className="px-3 py-2">
                {editandoId === c.id ? (
                  <form onSubmit={(e) => salvarNome(e, c.id)} noValidate className="flex flex-col gap-2 py-1">
                    <Input
                      label={`Novo nome para ${c.nome}`}
                      // autoFocus aqui funciona: o campo é montado com a janela já aberta.
                      autoFocus
                      autoComplete="off"
                      maxLength={MAX_NOME_CATEGORIA}
                      value={nome}
                      onChange={(e) => {
                        setNome(e.target.value)
                        setErro(undefined)
                      }}
                      error={erro}
                    />
                    <div className="flex gap-2">
                      <Button type="submit" disabled={ocupado} className="flex-1">
                        Salvar
                      </Button>
                      <Button variant="secundario" onClick={resetarLinha} className="flex-1">
                        Cancelar
                      </Button>
                    </div>
                  </form>
                ) : confirmandoId === c.id ? (
                  <div className="flex flex-col gap-2 py-1">
                    <p className="text-sm">
                      <strong>Excluir “{c.nome}”?</strong> Ela sai da lista, mas as contas já cadastradas continuam no
                      histórico com esse nome.
                    </p>
                    <div className="flex gap-2">
                      <Button variant="perigo" disabled={ocupado} onClick={() => excluir(c.id)} className="flex-1">
                        Excluir
                      </Button>
                      {/* Foco no Cancelar (a opção segura): um Enter sem querer não apaga nada. */}
                      <Button variant="secundario" autoFocus onClick={resetarLinha} className="flex-1">
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <TipoContaIcon tipo="personalizada" className="size-5 shrink-0 text-texto-sec" />
                    <span className="min-w-0 flex-1 truncate font-medium">{c.nome}</span>
                    <IconButton
                      label={`Renomear ${c.nome}`}
                      icon={<Pencil className="size-5" />}
                      onClick={() => {
                        resetarLinha()
                        setEditandoId(c.id)
                        setNome(c.nome)
                      }}
                    />
                    <IconButton
                      label={`Excluir ${c.nome}`}
                      icon={<Trash2 className="size-5 text-atraso" />}
                      onClick={() => {
                        resetarLinha()
                        setConfirmandoId(c.id)
                      }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="cat-padrao" className="flex flex-col gap-2">
        <h3 id="cat-padrao" className="font-semibold">
          Categorias padrão
        </h3>
        <p className="text-sm text-texto-sec">
          Desligue as que sua casa não usa. Elas saem da lista, e dá para ligar de novo quando quiser.
        </p>
        <ul className="flex flex-col divide-y divide-borda rounded-xl border border-borda">
          {LISTA_TIPOS.map((tipo) => (
            <li key={tipo} className="flex items-center gap-2 px-3">
              <TipoContaIcon tipo={tipo} className="size-5 shrink-0 text-texto-sec" />
              <div className="flex-1">
                <Switch
                  label={TIPOS_CONTA[tipo].label}
                  checked={!tiposOcultos.includes(tipo)}
                  onChange={(visivel) => alternarTipo(tipo, visivel)}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="text-sm text-texto-sec">“Outros” fica sempre na lista, para nunca faltar onde lançar uma conta.</p>
      </section>

      <Button fullWidth onClick={fechar}>
        Pronto
      </Button>
    </Dialog>
  )
}
