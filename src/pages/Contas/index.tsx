import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ContaConfirmarItem } from '../../components/contas/ContaConfirmarItem'
import { ContaItem } from '../../components/contas/ContaItem'
import { MonthSelector } from '../../components/contas/MonthSelector'
import { PagasResumo } from '../../components/contas/PagasResumo'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import { Aviso, Badge, Button, buttonClasses, Card, type AvisoInfo } from '../../components/ui'
import { PagamentoAtrasado } from '../../components/contas/PagamentoAtrasado'
import { nomeDoResponsavel } from '../../lib/casa'
import { multaEJuros, resumirMes } from '../../lib/contasDoMes'
import { formatarMoeda } from '../../lib/formatacao'
import { ehMesValido, mesDaData, nomeDoMes } from '../../lib/mes'
import { nomeDaConta } from '../../lib/tiposConta'
import {
  confirmarConta,
  desfazerPagamento,
  HOJE,
  listarCategorias,
  listarContasDoMes,
  listarMembros,
  pagarConta,
  primeiroMesComDados,
} from '../../services/provisorio'
import type { CategoriaPersonalizada, Conta, Membro, MesISO } from '../../types'

const MES_ATUAL = mesDaData(HOJE)

/**
 * Contas do mês: "Para confirmar" (recorrentes geradas pelo histórico), "Pendentes" e o
 * resumo das "Pagas". Toda conta e todo total vêm de lib/contasDoMes; a tela só exibe.
 *
 * O mês fica na URL (?mes=2026-11): recarregar a página ou voltar de outra tela mantém o
 * mês escolhido, e o link "Ver contas do mês" da Nova conta abre direto no mês certo.
 */
export default function Contas() {
  const [params, setParams] = useSearchParams()
  const mesUrl = params.get('mes')
  // Mês inválido ou no futuro na URL cai no mês atual (ainda não existem contas futuras).
  const mes: MesISO = ehMesValido(mesUrl) && mesUrl <= MES_ATUAL ? mesUrl : MES_ATUAL

  const [contas, setContas] = useState<Conta[] | null>(null)
  const [erro, setErro] = useState(false)
  const [membros, setMembros] = useState<Membro[]>([])
  const [categorias, setCategorias] = useState<CategoriaPersonalizada[]>([])
  const [mesMinimo, setMesMinimo] = useState<MesISO | undefined>()
  /** Id da conta com ação em andamento: desabilita os botões dela contra toque duplo. */
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [aviso, setAviso] = useState<AvisoInfo | null>(null)
  /** Conta atrasada com o painel "quanto você pagou?" aberto (uma por vez). */
  const [pagandoId, setPagandoId] = useState<string | null>(null)
  /** Incrementado pelo "Tentar de novo" para refazer a busca do mesmo mês. */
  const [tentativa, setTentativa] = useState(0)

  // Dados que não mudam com o mês: carregados uma vez.
  useEffect(() => {
    Promise.all([listarMembros(), listarCategorias(), primeiroMesComDados()]).then(([m, cats, minimo]) => {
      setMembros(m.membros)
      setCategorias(cats)
      setMesMinimo(minimo)
    })
  }, [])

  // Contas do mês: recarregadas a cada troca de mês.
  useEffect(() => {
    let ativo = true // ignora a resposta de um mês antigo se a pessoa já trocou de mês
    setContas(null)
    setErro(false)
    listarContasDoMes(mes)
      .then((lista) => ativo && setContas(lista))
      .catch(() => ativo && setErro(true))
    return () => {
      ativo = false
    }
  }, [mes, tentativa])

  const resumo = useMemo(() => (contas ? resumirMes(contas, mes, HOJE) : null), [contas, mes])
  const nomeDe = (c: Conta) => nomeDaConta(c, categorias)
  const responsavelDe = (c: Conta) => nomeDoResponsavel(c.responsavelId, membros)

  function trocarMes(novo: MesISO) {
    setAviso(null)
    setPagandoId(null)
    // replace: trocar de mês não empilha histórico. Senão o "voltar" do celular passaria
    // mês a mês em vez de sair da tela.
    setParams({ mes: novo }, { replace: true })
  }

  /** Executa uma ação numa conta e troca a versão antiga pela que o "servidor" devolveu. */
  async function agir(id: string, acao: () => Promise<Conta>): Promise<Conta | null> {
    setOcupadoId(id)
    try {
      const nova = await acao()
      setContas((lista) => lista && lista.map((c) => (c.id === id ? nova : c)))
      return nova
    } catch {
      setAviso({ texto: 'Não foi possível salvar. Tente de novo.' })
      return null
    } finally {
      setOcupadoId(null)
    }
  }

  async function confirmar(conta: Conta, valor: number) {
    const nova = await agir(conta.id, () => confirmarConta(conta.id, valor))
    if (nova) setAviso({ texto: `${nomeDe(nova)} confirmada: ${formatarMoeda(nova.valor)}.` })
  }

  async function pagar(conta: Conta, valorPago?: number) {
    const nova = await agir(conta.id, () => pagarConta(conta.id, valorPago))
    if (nova) {
      setPagandoId(null)
      const multa = multaEJuros(nova)
      setAviso({
        texto:
          multa > 0
            ? `${nomeDe(nova)} marcada como paga, com ${formatarMoeda(multa)} de multa e juros.`
            : `${nomeDe(nova)} marcada como paga.`,
        onDesfazer: async () => {
          setAviso(null)
          await agir(conta.id, () => desfazerPagamento(conta.id))
        },
      })
    }
  }

  return (
    <>
      <TopBar title="Contas" />
      <PageContent>
        <MonthSelector mes={mes} onChange={trocarMes} min={mesMinimo} max={MES_ATUAL} />

        {erro && (
          <Card className="flex flex-col items-start gap-3">
            <p>Não foi possível carregar as contas.</p>
            <Button variant="secundario" onClick={() => setTentativa((n) => n + 1)}>
              Tentar de novo
            </Button>
          </Card>
        )}

        {!erro && !resumo && (
          <p role="status" className="py-8 text-center text-texto-sec">
            Carregando contas…
          </p>
        )}

        {resumo && contas?.length === 0 && (
          <Card className="flex flex-col items-start gap-3">
            <p>Nenhuma conta em {nomeDoMes(mes).toLowerCase()}.</p>
            <Link to="/contas/nova" className={buttonClasses('primario')}>
              Cadastrar conta
            </Link>
          </Card>
        )}

        {resumo && contas && contas.length > 0 && (
          <>
            {/* Totais do mês: uma linha só. O cartão grande com a barra fica no Início. */}
            <Card className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-sm text-texto-sec">Total do mês</p>
                <p className="valor text-lg font-bold">{formatarMoeda(resumo.totalPrevisto)}</p>
              </div>
              <div>
                <p className="text-sm text-texto-sec">Falta pagar</p>
                <p className="valor text-lg font-bold">{formatarMoeda(resumo.falta)}</p>
              </div>
            </Card>

            {resumo.paraConfirmar.length > 0 && (
              <section aria-labelledby="sec-confirmar" className="flex flex-col gap-2">
                <h2 id="sec-confirmar" className="flex items-center gap-2 text-lg font-semibold">
                  Para confirmar <Badge tone="alerta">{resumo.paraConfirmar.length}</Badge>
                </h2>
                <p className="text-sm text-texto-sec">
                  Estas contas se repetem todo mês, então já deixamos prontas. Confira o valor da fatura e confirme.
                </p>
                <ul className="divide-y divide-borda rounded-card border border-borda bg-superficie">
                  {resumo.paraConfirmar.map((c) => (
                    <ContaConfirmarItem
                      key={c.id}
                      conta={c}
                      nome={nomeDe(c)}
                      ocupado={ocupadoId === c.id}
                      onConfirmar={(valor) => confirmar(c, valor)}
                    />
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="sec-pendentes" className="flex flex-col gap-2">
              <h2 id="sec-pendentes" className="text-lg font-semibold">
                Pendentes
              </h2>
              {resumo.pendentes.length === 0 ? (
                <p className="rounded-card border border-borda bg-superficie p-4 text-texto-sec">
                  Nada pendente neste mês.
                </p>
              ) : (
                <ul className="divide-y divide-borda rounded-card border border-borda bg-superficie">
                  {resumo.pendentes.map((c) => (
                    <ContaItem key={c.id} conta={c} nome={nomeDe(c)} responsavel={responsavelDe(c)}>
                      {pagandoId === c.id ? (
                        <PagamentoAtrasado
                          conta={c}
                          ocupado={ocupadoId === c.id}
                          onConfirmar={(valorPago) => pagar(c, valorPago)}
                          onCancelar={() => setPagandoId(null)}
                        />
                      ) : (
                        <Button
                          variant="texto"
                          disabled={ocupadoId === c.id}
                          // Atrasada: abre o painel para dizer quanto pagou (pode ter multa).
                          // Em dia: paga direto, com um toque.
                          onClick={() => (c.status === 'atrasada' ? setPagandoId(c.id) : pagar(c))}
                          className="-ml-3 self-start"
                        >
                          Marcar como paga
                        </Button>
                      )}
                    </ContaItem>
                  ))}
                </ul>
              )}
            </section>

            <PagasResumo pagas={resumo.pagas} total={resumo.totalPago} nomeDe={nomeDe} />
          </>
        )}
      </PageContent>
      <Aviso aviso={aviso} onFechar={() => setAviso(null)} />
    </>
  )
}
