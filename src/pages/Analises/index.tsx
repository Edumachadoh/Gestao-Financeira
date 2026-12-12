import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { GraficoMensal } from '../../components/analises/GraficoMensal'
import { ParticipacaoLista } from '../../components/analises/ParticipacaoLista'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import { Button, Card, SegmentedControl } from '../../components/ui'
import { contarAtrasos, mesesDoPeriodo, participacaoPorTipo, totaisMensais, totalMultasEJuros } from '../../lib/analises'
import { percentualComprometido } from '../../lib/comprometimento'
import { formatarMoeda, formatarPercentual } from '../../lib/formatacao'
import { mesDaData, nomeDoMes, somarMeses } from '../../lib/mes'
import { media } from '../../lib/anomalia'
import { MESES_PREVISAO, preverProximoMes } from '../../lib/previsao'
import { HOJE, listarCategorias, listarContasEntre, obterCasa } from '../../services/provisorio'
import type { CategoriaPersonalizada, Conta } from '../../types'

const MES = mesDaData(HOJE)
const PERIODOS = [
  { value: '6', label: '6 meses' },
  { value: '12', label: '12 meses' },
  { value: '24', label: '24 meses' },
] as const
type Periodo = (typeof PERIODOS)[number]['value']
const MAIOR_PERIODO = 24

interface Dados {
  contas: Conta[]
  categorias: CategoriaPersonalizada[]
  renda: number | undefined
}

/**
 * Análises: como as contas se comportaram ao longo do tempo.
 * Busca os 24 meses uma vez só; trocar o filtro apenas recorta o que já está na memória
 * (troca instantânea, sem "carregando"). Trade-off: com o back-end, 24 meses de contas de
 * uma casa são poucas centenas de linhas, então baixar tudo continua barato.
 */
export default function Analises() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const [periodo, setPeriodo] = useState<Periodo>('12')

  useEffect(() => {
    let ativo = true
    setErro(false)
    Promise.all([listarContasEntre(somarMeses(MES, 1 - MAIOR_PERIODO), MES), listarCategorias(), obterCasa()])
      .then(([contas, categorias, casa]) => ativo && setDados({ contas, categorias, renda: casa.rendaMensal }))
      .catch(() => ativo && setErro(true))
    return () => {
      ativo = false
    }
  }, [tentativa])

  const analise = useMemo(() => {
    if (!dados) return null
    const meses = mesesDoPeriodo(MES, Number(periodo))
    const doPeriodo = dados.contas.filter((c) => meses.includes(c.competencia))
    const totais = totaisMensais(dados.contas, meses)
    // A previsão usa sempre os 3 últimos meses, qualquer que seja o filtro: o filtro muda
    // o que se vê do passado, não o que se espera do futuro.
    const ultimos = totaisMensais(dados.contas, mesesDoPeriodo(MES, MESES_PREVISAO)).map((t) => t.total)
    const valorPrevisto = preverProximoMes(ultimos)
    const totalDoMes = totais.at(-1)?.total ?? 0
    return {
      totais,
      mediaMensal: media(totais.map((t) => t.total)),
      previsao: valorPrevisto === null ? null : { mes: somarMeses(MES, 1), total: valorPrevisto },
      comprometidoMes: percentualComprometido(totalDoMes, dados.renda),
      comprometidoMedia: percentualComprometido(media(totais.map((t) => t.total)), dados.renda),
      atrasos: contarAtrasos(doPeriodo, HOJE),
      multas: totalMultasEJuros(doPeriodo),
      participacao: participacaoPorTipo(doPeriodo, dados.categorias),
    }
  }, [dados, periodo])

  const textoPeriodo = `nos últimos ${periodo} meses`

  return (
    <>
      <TopBar title="Análises" />
      <PageContent>
        {erro ? (
          <Card className="flex flex-col items-start gap-3">
            <p role="alert">Não foi possível carregar as análises.</p>
            <Button variant="secundario" onClick={() => setTentativa((n) => n + 1)}>
              Tentar de novo
            </Button>
          </Card>
        ) : !analise ? (
          <p role="status" className="py-8 text-center text-texto-sec">
            Carregando análises…
          </p>
        ) : (
          <>
            {/* Filtro numa linha só, acima de tudo: vale para todos os cartões e gráficos abaixo. */}
            <SegmentedControl legend="Período" hideLegend options={[...PERIODOS]} value={periodo} onChange={setPeriodo} />

            <Card as="section" aria-labelledby="total-mensal" className="flex flex-col gap-3">
              <div>
                <h2 id="total-mensal" className="text-lg font-semibold">
                  Total por mês
                </h2>
                <p className="text-sm text-texto-sec">
                  Média de {formatarMoeda(analise.mediaMensal)} {textoPeriodo}
                </p>
              </div>

              <GraficoMensal totais={analise.totais} previsao={analise.previsao} />

              {/* Chave da previsão: só aparece porque há dois "estilos" de barra. Não usa cor
                  para distinguir, e sim o contorno tracejado, igual ao do gráfico. */}
              {analise.previsao && (
                <p className="flex items-start gap-2 text-sm text-texto-sec">
                  <span
                    aria-hidden="true"
                    className="mt-1 inline-block h-3.5 w-3 shrink-0 rounded-t-sm border-[1.5px] border-dashed border-grafico bg-primaria-suave"
                  />
                  <span>
                    Previsão para {nomeDoMes(analise.previsao.mes).split(' ')[0]!.toLowerCase()}:{' '}
                    <strong className="valor font-semibold text-texto">{formatarMoeda(analise.previsao.total)}</strong>{' '}
                    (média dos últimos {MESES_PREVISAO} meses)
                  </span>
                </p>
              )}

              <TabelaMensal totais={analise.totais} previsao={analise.previsao} />
            </Card>

            <section aria-labelledby="indicadores" className="flex flex-col gap-2">
              <h2 id="indicadores" className="sr-only">
                Indicadores
              </h2>
              <div className="grid grid-cols-3 gap-2">
                <Indicador titulo="Da renda">
                  {analise.comprometidoMes === null ? (
                    <Link to="/configuracoes" className="text-sm font-medium text-primaria underline">
                      Informe a renda
                    </Link>
                  ) : (
                    <>
                      <p className="font-display text-2xl font-bold">{formatarPercentual(analise.comprometidoMes)}</p>
                      <p className="text-xs text-texto-sec">
                        em {nomeDoMes(MES).split(' ')[0]!.toLowerCase()}; média{' '}
                        {formatarPercentual(analise.comprometidoMedia ?? 0)}
                      </p>
                    </>
                  )}
                </Indicador>
                <Indicador titulo="Atrasos">
                  <p className="font-display text-2xl font-bold">{analise.atrasos.total}</p>
                  <p className="text-xs text-texto-sec">
                    {analise.atrasos.pagasComAtraso} pagas depois do prazo
                    {analise.atrasos.emAberto > 0 && `, ${analise.atrasos.emAberto} em aberto`}
                  </p>
                </Indicador>
                <Indicador titulo="Multas e juros">
                  <p className="font-display text-2xl font-bold">{formatarMoeda(analise.multas)}</p>
                  <p className="text-xs text-texto-sec">pagos a mais</p>
                </Indicador>
              </div>
              <p className="text-xs text-texto-sec">Atrasos e multas contam {textoPeriodo}.</p>
            </section>

            <Card as="section" aria-labelledby="para-onde" className="flex flex-col gap-3">
              <div>
                <h2 id="para-onde" className="text-lg font-semibold">
                  Para onde vai o dinheiro
                </h2>
                <p className="text-sm text-texto-sec">
                  Quanto cada tipo de conta pesou {textoPeriodo}. Toque em um para ver os detalhes.
                </p>
              </div>
              {analise.participacao.length === 0 ? (
                <p className="text-texto-sec">Nenhuma conta neste período.</p>
              ) : (
                <ParticipacaoLista itens={analise.participacao} />
              )}
            </Card>
          </>
        )}
      </PageContent>
    </>
  )
}

/**
 * Número de destaque com rótulo em cima. Sem tabular-nums de propósito: algarismos de largura
 * fixa só ajudam a alinhar números em coluna; num número isolado deixam o espaçamento estranho.
 */
function Indicador({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-1 p-3">
      <h3 className="text-xs font-medium text-texto-sec">{titulo}</h3>
      {children}
    </Card>
  )
}

/**
 * O "gêmeo" do gráfico em tabela: quem usa leitor de tela, ou quer o valor exato de cada mês,
 * lê aqui. Fica recolhido para não dobrar o tamanho da tela.
 */
function TabelaMensal({
  totais,
  previsao,
}: {
  totais: { mes: string; total: number }[]
  previsao: { mes: string; total: number } | null
}) {
  return (
    <details className="group">
      <summary className="-mx-2 flex min-h-11 cursor-pointer items-center rounded-lg px-2 text-sm font-medium text-primaria hover:bg-primaria-suave">
        <span className="group-open:hidden">Ver valores em tabela</span>
        <span className="hidden group-open:inline">Esconder tabela</span>
      </summary>
      <table className="mt-2 w-full text-sm">
        <caption className="sr-only">Total de contas por mês</caption>
        <thead>
          <tr className="border-b border-borda text-left text-texto-sec">
            <th scope="col" className="py-2 font-medium">
              Mês
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">
          {/* Mais recente primeiro: é o que a pessoa procura ao abrir a tabela. */}
          {previsao && (
            <tr className="text-texto-sec">
              <th scope="row" className="py-2 text-left font-normal">
                {nomeDoMes(previsao.mes)} (previsão)
              </th>
              <td className="valor py-2 text-right">{formatarMoeda(previsao.total)}</td>
            </tr>
          )}
          {[...totais].reverse().map((t) => (
            <tr key={t.mes}>
              <th scope="row" className="py-2 text-left font-normal">
                {nomeDoMes(t.mes)}
              </th>
              <td className="valor py-2 text-right">{formatarMoeda(t.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
