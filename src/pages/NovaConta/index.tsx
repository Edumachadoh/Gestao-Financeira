import { useEffect, useMemo, useRef, useState, type SubmitEvent } from 'react'
import { CircleCheck, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { SugestoesDescricao } from '../../components/contas/SugestoesDescricao'
import { TipoContaIcon } from '../../components/contas/TipoContaIcon'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import { Button, ChipGroup, Input, MoneyInput, Select, Switch, type ChipOption } from '../../components/ui'
import { opcoesDeCategoria, sugerirDescricoes } from '../../lib/categorias'
import { formatarData, formatarMoeda } from '../../lib/formatacao'
import { MAX_DESCRICAO, validarNovaConta, type FormNovaConta } from '../../lib/novaConta'
import { ehAdministrador } from '../../lib/permissoes'
import { ehTipoPadrao, nomeDaConta, TIPOS_CONTA, unidadeDoTipo } from '../../lib/tiposConta'
import type { CategoriaPersonalizada, Conta, Membro, TipoConta } from '../../types'
import {
  criarConta,
  listarCategorias,
  listarDescricoesOutros,
  listarMembros,
  listarTiposOcultos,
} from '../../services/provisorio'
import { EditarCategoriasDialog } from './EditarCategoriasDialog'
import { NovaCategoriaDialog } from './NovaCategoriaDialog'

function formVazio(responsavelId: string): FormNovaConta {
  return {
    categoria: undefined,
    valorCentavos: null,
    vencimento: '',
    responsavelId,
    recorrente: true,
    consumo: '',
    descricao: '',
  }
}

/** Converte as opções (regra em lib/categorias) em chips com ícone (parte visual). */
function montarChips(categorias: CategoriaPersonalizada[], tiposOcultos: TipoConta[]): ChipOption<string>[] {
  return opcoesDeCategoria(categorias, tiposOcultos).map((o) => ({
    value: o.chave,
    label: o.label,
    icon: <TipoContaIcon tipo={o.tipo} />,
  }))
}

/**
 * Nova conta. Meta: cadastrar em menos de 30 segundos. O que ajuda nisso:
 * - ordem dos campos = ordem em que a pessoa lê a fatura (tipo → valor → vencimento);
 * - responsável já vem com quem está usando o app;
 * - "Repete todo mês" já vem certo para o tipo escolhido (ligado para luz, desligado para IPTU);
 * - consumo só aparece para luz, água e gás; descrição só para "Outros", com sugestões;
 * - botão Salvar fixo no rodapé, sempre ao alcance do polegar;
 * - depois de salvar, o formulário limpa e fica pronto para a próxima conta
 *   (no começo do mês a pessoa costuma lançar várias de uma vez).
 *
 * Sem autoFocus no valor de propósito: no celular ele abriria o teclado e cobriria os chips de tipo.
 */
export default function NovaConta() {
  const [membros, setMembros] = useState<Membro[]>([])
  const [usuarioAtualId, setUsuarioAtualId] = useState('')
  const [categorias, setCategorias] = useState<CategoriaPersonalizada[]>([])
  const [tiposOcultos, setTiposOcultos] = useState<TipoConta[]>([])
  const [historicoDescricoes, setHistoricoDescricoes] = useState<string[]>([])
  const [form, setForm] = useState<FormNovaConta>(formVazio(''))
  /** Os erros só aparecem depois da 1ª tentativa de salvar. Antes disso, ninguém quer ver campo vermelho. */
  const [tentativas, setTentativas] = useState(0)
  /** Qual botão está salvando (para mostrar "Salvando…" só nele). */
  const [salvando, setSalvando] = useState<'normal' | 'paga' | null>(null)
  const [erroAoSalvar, setErroAoSalvar] = useState<string | null>(null)
  const [ultimaSalva, setUltimaSalva] = useState<Conta | null>(null)
  const [janela, setJanela] = useState<'nova' | 'editar' | null>(null)
  /** Texto lido pelo leitor de tela após ações sem mudança de página (ex.: categoria criada). */
  const [anuncio, setAnuncio] = useState('')
  /** Se a pessoa mexeu no interruptor, a troca de tipo não sobrescreve a escolha dela. */
  const recorrenteTocado = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    let ativo = true // evita setState depois de sair da tela
    Promise.all([listarMembros(), listarCategorias(), listarTiposOcultos(), listarDescricoesOutros()]).then(
      ([{ membros, usuarioAtualId }, cats, ocultos, descricoes]) => {
        if (!ativo) return
        setMembros(membros)
        setUsuarioAtualId(usuarioAtualId)
        setCategorias(cats)
        setTiposOcultos(ocultos)
        setHistoricoDescricoes(descricoes)
        setForm((f) => ({ ...f, responsavelId: f.responsavelId || usuarioAtualId }))
      },
    )
    return () => {
      ativo = false
    }
  }, [])

  // Toda regra mora em src/lib; a tela só exibe o resultado.
  const opcoes = useMemo(() => montarChips(categorias, tiposOcultos), [categorias, tiposOcultos])
  const validacao = useMemo(() => validarNovaConta(form, categorias), [form, categorias])
  const erros = tentativas > 0 && !validacao.ok ? validacao.erros : {}
  const unidade = form.categoria ? unidadeDoTipo(form.categoria) : undefined
  const usuario = membros.find((m) => m.id === usuarioAtualId)
  const ehOutros = form.categoria === 'outros'
  const sugestoes = useMemo(
    () => (ehOutros ? sugerirDescricoes(form.descricao, historicoDescricoes) : []),
    [ehOutros, form.descricao, historicoDescricoes],
  )

  // Depois de uma tentativa com erro, leva o foco ao 1º campo inválido. O leitor de tela
  // lê o campo junto com a mensagem de erro (aria-describedby). Roda após o render,
  // quando os aria-invalid já estão no DOM.
  useEffect(() => {
    if (tentativas === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativas])

  function atualizar(parcial: Partial<FormNovaConta>) {
    setForm((f) => ({ ...f, ...parcial }))
    setUltimaSalva(null) // começou outra conta: o aviso de "salva" sai
    setErroAoSalvar(null)
  }

  function escolherCategoria(chave: string, lista = categorias) {
    const recorrentePadrao = ehTipoPadrao(chave)
      ? TIPOS_CONTA[chave].recorrentePadrao
      : (lista.find((c) => c.id === chave)?.recorrentePadrao ?? false)
    atualizar({
      categoria: chave,
      // kWh digitado não vale como m³: ao trocar de unidade, o consumo é limpo.
      ...(unidadeDoTipo(chave) !== unidade ? { consumo: '' } : {}),
      ...(recorrenteTocado.current ? {} : { recorrente: recorrentePadrao }),
    })
  }

  function aoCriarCategoria(nova: CategoriaPersonalizada) {
    const lista = [...categorias, nova]
    setCategorias(lista)
    // Já deixa a categoria nova selecionada: foi para isso que a pessoa a criou.
    escolherCategoria(nova.id, lista)
    setAnuncio(`Categoria ${nova.nome} criada e selecionada.`)
  }

  /**
   * Se a categoria escolhida no formulário foi escondida ou excluída na janela de edição,
   * a seleção é desfeita: senão o formulário guardaria uma escolha que não aparece mais na tela.
   */
  function desmarcarSeSumiu(novasCategorias: CategoriaPersonalizada[], novosOcultos: TipoConta[]) {
    const chave = form.categoria
    if (chave && !opcoesDeCategoria(novasCategorias, novosOcultos).some((o) => o.chave === chave)) {
      atualizar({ categoria: undefined, consumo: '', descricao: '' })
    }
  }

  async function salvar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (salvando) return // evita conta duplicada com toque duplo
    // Os dois botões são "submit" do mesmo formulário; o `submitter` diz qual foi tocado.
    // Enter num campo aciona o primeiro botão ("Salvar"), o caminho mais comum e mais seguro.
    const jaPaga = (e.nativeEvent.submitter as HTMLButtonElement | null)?.value === 'paga'
    if (!validacao.ok) {
      setTentativas((n) => n + 1)
      return
    }
    setSalvando(jaPaga ? 'paga' : 'normal')
    try {
      const conta = await criarConta(validacao.dados, { jaPaga })
      if (conta.descricao) setHistoricoDescricoes((h) => [conta.descricao!, ...h])
      setUltimaSalva(conta)
      setAnuncio('')
      setForm(formVazio(usuarioAtualId))
      setTentativas(0)
      recorrenteTocado.current = false
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setErroAoSalvar('Não foi possível salvar. Confira sua internet e tente de novo.')
    } finally {
      setSalvando(null)
    }
  }

  return (
    <>
      <TopBar title="Nova conta" back />
      <PageContent>
        {/* role="status": o leitor de tela anuncia o sucesso sem tirar o foco de onde a pessoa está. */}
        <div role="status">
          {anuncio && <p className="sr-only">{anuncio}</p>}
          {ultimaSalva && (
            <div className="flex gap-3 rounded-card bg-primaria-suave p-4 text-primaria">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <div className="flex flex-1 flex-col gap-1">
                <p className="font-semibold">
                  {nomeDaConta(ultimaSalva, categorias)} de {formatarMoeda(ultimaSalva.valor)}{' '}
                  {ultimaSalva.status === 'paga' ? 'salva como paga' : 'salva'}
                </p>
                <p className="text-sm text-texto">
                  {ultimaSalva.status === 'paga' && ultimaSalva.dataPagamento
                    ? `Paga em ${formatarData(ultimaSalva.dataPagamento)}`
                    : `Vence em ${formatarData(ultimaSalva.vencimento)}${
                        ultimaSalva.status === 'atrasada' ? ', ou seja, já está atrasada' : ''
                      }`}
                  . Pode cadastrar a próxima.
                </p>
                <Link to={`/contas?mes=${ultimaSalva.competencia}`} className="mt-1 self-start font-semibold underline underline-offset-4">
                  Ver contas do mês
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* noValidate: a validação nativa do navegador mostra balões em inglês ou com estilo
            diferente em cada aparelho. A nossa mostra mensagens em português e no padrão do app. */}
        <form ref={formRef} onSubmit={salvar} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <ChipGroup
              legend="Tipo de conta"
              options={opcoes}
              value={form.categoria}
              onChange={(chave) => escolherCategoria(chave)}
              columns={4}
              error={erros.categoria}
            />
            <div className="flex flex-wrap gap-x-4">
              <Button
                variant="texto"
                icon={<Plus className="size-5" />}
                onClick={() => setJanela('nova')}
                className="px-1"
                aria-haspopup="dialog"
              >
                Nova categoria
              </Button>
              <Button
                variant="texto"
                icon={<Pencil className="size-5" />}
                onClick={() => setJanela('editar')}
                className="px-1"
                aria-haspopup="dialog"
              >
                Editar categorias
              </Button>
            </div>
          </div>

          {ehOutros && (
            <div className="flex flex-col gap-4">
              <Input
                label="O que é esta conta?"
                placeholder="Ex.: Faxina, dentista"
                autoComplete="off"
                autoCapitalize="sentences"
                maxLength={MAX_DESCRICAO}
                value={form.descricao}
                onChange={(e) => atualizar({ descricao: e.target.value })}
                error={erros.descricao}
              />
              <SugestoesDescricao sugestoes={sugestoes} onEscolher={(descricao) => atualizar({ descricao })} />
            </div>
          )}

          <MoneyInput
            label="Valor (R$)"
            size="destaque"
            centavos={form.valorCentavos}
            onChange={(valorCentavos) => atualizar({ valorCentavos })}
            error={erros.valor}
          />

          <Input
            label="Vencimento"
            type="date"
            // O valor de <input type="date"> já é 'AAAA-MM-DD', o mesmo formato do modelo.
            // O seletor nativo mostra dd/mm/aaaa num aparelho em português.
            value={form.vencimento}
            onChange={(e) => atualizar({ vencimento: e.target.value })}
            error={erros.vencimento}
          />

          {unidade && (
            <Input
              label={`Consumo do mês (${unidade})`}
              hint="Opcional. Fica na conta, perto do valor. Serve para explicar por que a conta subiu ou desceu."
              inputMode="decimal"
              autoComplete="off"
              placeholder={unidade === 'kWh' ? 'Ex.: 260' : 'Ex.: 12,5'}
              suffix={unidade}
              value={form.consumo}
              onChange={(e) => atualizar({ consumo: e.target.value })}
              error={erros.consumo}
            />
          )}

          {/* Administrador organiza as contas da família: pode lançar no nome de qualquer pessoa.
              Membro comum só lança no próprio nome; em vez de um seletor travado (que parece
              defeito), mostra só a informação. O serviço aplica a mesma regra (lib/permissoes). */}
          {usuario && !ehAdministrador(usuario) ? (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Quem vai pagar</span>
              <p className="font-medium">{usuario.nome} (você)</p>
              <p className="text-sm text-texto-sec">As contas que você cadastra ficam no seu nome.</p>
            </div>
          ) : (
            <Select
              label="Quem vai pagar"
              value={form.responsavelId}
              onChange={(e) => atualizar({ responsavelId: e.target.value })}
              // Convidados que ainda não entraram e quem saiu ficam de fora: não veriam a conta.
              options={membros
                .filter((m) => !m.convitePendente && !m.removido)
                .map((m) => ({ value: m.id, label: m.id === usuarioAtualId ? `${m.nome} (você)` : m.nome }))}
              disabled={membros.length === 0}
              error={erros.responsavelId}
            />
          )}

          <Switch
            label="Repete todo mês"
            descricao="No mês que vem a conta já aparece para você só confirmar o valor."
            checked={form.recorrente}
            onChange={(recorrente) => {
              recorrenteTocado.current = true
              atualizar({ recorrente })
            }}
          />

          {/* Rodapé fixo: o botão fica sempre visível, mesmo com o formulário rolado.
              O fundo levemente transparente avisa que há conteúdo passando por baixo. */}
          <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 bg-fundo/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
            {erroAoSalvar && (
              <p role="alert" className="text-sm font-medium text-atraso">
                {erroAoSalvar}
              </p>
            )}
            {/* "Salvar" vem primeiro no código: é o padrão do Enter e o primeiro no Tab.
                Visualmente também é o principal (cheio); "como paga" é o secundário (contorno). */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="submit"
                name="acao"
                value="normal"
                disabled={salvando !== null}
                aria-busy={salvando === 'normal' || undefined}
              >
                {salvando === 'normal' ? 'Salvando…' : 'Salvar'}
              </Button>
              <Button
                type="submit"
                name="acao"
                value="paga"
                variant="secundario"
                disabled={salvando !== null}
                aria-busy={salvando === 'paga' || undefined}
                className="px-3"
              >
                {salvando === 'paga' ? 'Salvando…' : 'Salvar como paga'}
              </Button>
            </div>
            <p className="text-center text-xs text-texto-sec">
              Já pagou? “Salvar como paga” registra o pagamento junto.
            </p>
          </div>
        </form>

        {/* Fora do <form> de propósito: as janelas têm formulários próprios, e formulário
            dentro de formulário é HTML inválido. */}
        <NovaCategoriaDialog
          open={janela === 'nova'}
          onClose={() => setJanela(null)}
          existentes={categorias}
          onCriada={aoCriarCategoria}
        />
        <EditarCategoriasDialog
          open={janela === 'editar'}
          onClose={() => setJanela(null)}
          categorias={categorias}
          tiposOcultos={tiposOcultos}
          onCategoriasChange={(lista) => {
            setCategorias(lista)
            desmarcarSeSumiu(lista, tiposOcultos)
          }}
          onTiposOcultosChange={(lista) => {
            setTiposOcultos(lista)
            desmarcarSeSumiu(categorias, lista)
          }}
        />
      </PageContent>
    </>
  )
}
