import { useEffect, useMemo, useState } from 'react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { GraficoHistorico } from '../../components/detalhe/GraficoHistorico'
import { PorQueMudou } from '../../components/detalhe/PorQueMudou'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import { Alert, buttonClasses, Card, StatusBadge } from '../../components/ui'
import { detectarAnomalias, JANELA_MESES, media, variacaoPercentual } from '../../lib/anomalia'
import { nomeDoResponsavel } from '../../lib/casa'
import { statusAtual } from '../../lib/contasDoMes'
import { decomporVariacao, formatarConsumo, serieDaConta } from '../../lib/detalheConta'
import { formatarData, formatarMoeda } from '../../lib/formatacao'
import { nomeDoMes, somarMeses } from '../../lib/mes'
import { nomeDaConta } from '../../lib/tiposConta'
import { HOJE, listarCategorias, listarContasEntre, listarMembros, obterConta } from '../../services/provisorio'
import type { CategoriaPersonalizada, Conta, Membro } from '../../types'

/** Meses mostrados no gráfico (regra da especificação). */
const MESES_GRAFICO = 6

interface Dados {
  conta: Conta
  /** Contas do mês da conta e dos 6 anteriores: o suficiente para o gráfico e para a anomalia. */
  janela: Conta[]
  membros: Membro[]
  categorias: CategoriaPersonalizada[]
}

const mesSemAno = (mes: string) => nomeDoMes(mes).split(' ')[0]!

/**
 * Detalhe de uma conta: quanto veio, quanto mudou e por quê.
 * Abre a partir do alerta "conta acima do padrão" (Início) e de "Para onde vai o dinheiro"
 * (Análises). Funciona para qualquer conta; as partes de consumo só aparecem quando a conta
 * tem kWh/m³ informados nos dois meses (luz, água, gás).
 */
export default function DetalheConta() {
  const { id = '' } = useParams()
  const [dados, setDados] = useState<Dados | null>(null)
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'nao-encontrada' | 'erro'>('carregando')

  useEffect(() => {
    let ativo = true
    setEstado('carregando')
    ;(async () => {
      try {
        const conta = await obterConta(id)
        if (!ativo) return
        if (!conta) return setEstado('nao-encontrada')
        const [janela, m, categorias] = await Promise.all([
          listarContasEntre(somarMeses(conta.competencia, -JANELA_MESES), conta.competencia),
          listarMembros(),
          listarCategorias(),
        ])
        if (!ativo) return
        setDados({ conta, janela, membros: m.membros, categorias })
        setEstado('pronto')
      } catch {
        if (ativo) setEstado('erro')
      }
    })()
    return () => {
      ativo = false
    }
  }, [id])

  const analise = useMemo(() => {
    if (!dados) return null
    const { conta, janela } = dados
    const serie = serieDaConta(janela, conta, MESES_GRAFICO)
    const atual = serie.at(-1)
    const mesAnterior = somarMeses(conta.competencia, -1)
    const anterior = serie.find((p) => p.mes === mesAnterior)
    const anomalia = detectarAnomalias(janela, conta.competencia).find((a) => a.conta.id === conta.id)
    // Média dos 6 meses ANTERIORES (sem o atual), a mesma base que a regra do alerta usa.
    const antes = serieDaConta(janela, conta, JANELA_MESES + 1).slice(0, -1)
    const usaConsumo = Boolean(conta.unidade) && serie.every((p) => p.consumo !== undefined)
    const pontos = serie.map((p) => ({ mes: p.mes, valor: usaConsumo ? p.consumo! : p.valor }))
    return {
      serie,
      anterior,
      decomposicao: anterior && atual ? decomporVariacao(anterior, atual) : null,
      variacao: anterior ? variacaoPercentual(conta.valor, anterior.valor) : undefined,
      anomalia,
      mediaAnterior: antes.length > 0 ? media(antes.map((p) => p.valor)) : undefined,
      usaConsumo,
      pontos,
      mediaGrafico: media(pontos.map((p) => p.valor)),
    }
  }, [dados])

  const titulo = dados ? nomeDaConta(dados.conta, dados.categorias) : 'Detalhe da conta'

  return (
    <>
      <TopBar title={titulo} back />
      <PageContent>
        {estado === 'carregando' && (
          <p role="status" className="py-8 text-center text-texto-sec">
            Carregando…
          </p>
        )}
        {(estado === 'nao-encontrada' || estado === 'erro') && (
          <Card className="flex flex-col items-start gap-3">
            <p role="alert">
              {estado === 'erro' ? 'Não foi possível carregar esta conta.' : 'Esta conta não existe mais ou o link está errado.'}
            </p>
            <Link to="/contas" className={buttonClasses('secundario')}>
              Ver contas
            </Link>
          </Card>
        )}

        {estado === 'pronto' && dados && analise && (
          <>
            <Resumo dados={dados} variacao={analise.variacao} valorAnterior={analise.anterior?.valor} />

            {analise.anomalia && analise.mediaAnterior !== undefined && (
              <Alert tone="alerta" title="Veio acima do padrão">
                A média dos últimos {JANELA_MESES} meses foi {formatarMoeda(analise.mediaAnterior)}. Vale conferir a
                fatura e o que mudou na casa.
              </Alert>
            )}

            {analise.decomposicao && analise.anterior && dados.conta.unidade ? (
              <PorQueMudou
                anterior={{
                  nome: mesSemAno(analise.anterior.mes),
                  valor: analise.anterior.valor,
                  consumo: analise.anterior.consumo!,
                }}
                atual={{
                  nome: mesSemAno(dados.conta.competencia),
                  valor: analise.serie.at(-1)!.valor,
                  consumo: analise.serie.at(-1)!.consumo!,
                }}
                unidade={dados.conta.unidade}
                decomposicao={analise.decomposicao}
              />
            ) : (
              dados.conta.unidade &&
              analise.anterior && (
                // Luz/água/gás sem kWh ou m³ em algum dos meses: explica o que falta, em vez de sumir.
                <p className="rounded-card border border-borda bg-superficie p-4 text-sm text-texto-sec">
                  Para saber se a diferença veio do consumo ou da tarifa, informe o consumo ({dados.conta.unidade}) desta
                  conta e da do mês anterior. Ele vem escrito na fatura.
                </p>
              )
            )}

            {analise.pontos.length >= 2 && (
              <Card as="section" aria-labelledby="historico" className="flex flex-col gap-2">
                <h2 id="historico" className="text-lg font-semibold">
                  {analise.usaConsumo ? 'Consumo' : 'Valor'} nos últimos {MESES_GRAFICO} meses
                </h2>
                <GraficoHistorico
                  pontos={analise.pontos}
                  media={analise.mediaGrafico}
                  cor={analise.usaConsumo ? 'consumo' : 'grafico'}
                  formatar={(v) => (analise.usaConsumo ? formatarConsumo(v, dados.conta.unidade!) : formatarMoeda(v))}
                />
                {/* Gêmeo em tabela do gráfico, para leitor de tela e para conferir valores exatos. */}
                <details className="group">
                  <summary className="-mx-2 flex min-h-11 cursor-pointer items-center rounded-lg px-2 text-sm font-medium text-primaria hover:bg-primaria-suave">
                    <span className="group-open:hidden">Ver valores em tabela</span>
                    <span className="hidden group-open:inline">Esconder tabela</span>
                  </summary>
                  <table className="mt-2 w-full text-sm">
                    <caption className="sr-only">Histórico dos últimos {MESES_GRAFICO} meses</caption>
                    <thead>
                      <tr className="border-b border-borda text-left text-texto-sec">
                        <th scope="col" className="py-2 font-medium">
                          Mês
                        </th>
                        {analise.usaConsumo && (
                          <th scope="col" className="py-2 text-right font-medium">
                            Consumo
                          </th>
                        )}
                        <th scope="col" className="py-2 text-right font-medium">
                          Valor
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-borda">
                      {[...analise.serie].reverse().map((p) => (
                        <tr key={p.mes}>
                          <th scope="row" className="py-2 text-left font-normal">
                            {nomeDoMes(p.mes)}
                          </th>
                          {analise.usaConsumo && (
                            <td className="valor py-2 text-right">{formatarConsumo(p.consumo!, dados.conta.unidade!)}</td>
                          )}
                          <td className="valor py-2 text-right">{formatarMoeda(p.valor)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </Card>
            )}

            <Link to={`/contas?mes=${dados.conta.competencia}`} className={buttonClasses('secundario', { fullWidth: true })}>
              Ver contas de {mesSemAno(dados.conta.competencia).toLowerCase()}
            </Link>
          </>
        )}
      </PageContent>
    </>
  )
}

/** Cabeçalho: valor, variação em relação ao mês anterior e os dados da fatura. */
function Resumo({ dados, variacao, valorAnterior }: { dados: Dados; variacao?: number; valorAnterior?: number }) {
  const { conta, membros } = dados
  const status = statusAtual(conta, HOJE)
  const subiu = variacao !== undefined && variacao > 0
  const Icone = subiu ? TrendingUp : TrendingDown
  return (
    <Card as="section" aria-labelledby="resumo" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h2 id="resumo" className="font-sans text-sm font-medium text-texto-sec">
          {nomeDoMes(conta.competencia)}
        </h2>
        <StatusBadge status={status} />
      </div>
      <p className="font-display text-4xl font-bold">{formatarMoeda(conta.valor)}</p>
      {status === 'a_confirmar' && (
        <p className="-mt-2 text-sm text-texto-sec">Valor sugerido pelo mês passado, ainda a confirmar.</p>
      )}
      {variacao !== undefined && valorAnterior !== undefined && (
        <p className={subiu ? 'flex items-center gap-1.5 text-alerta' : 'flex items-center gap-1.5 text-primaria'}>
          {variacao !== 0 && <Icone aria-hidden="true" className="size-5 shrink-0" />}
          <span className="font-semibold">
            {variacao === 0 ? 'Igual' : `${variacao > 0 ? '+' : '−'}${Math.abs(variacao)}%`}
          </span>
          <span className="text-texto-sec">
            em relação a {mesSemAno(somarMeses(conta.competencia, -1)).toLowerCase()} ({formatarMoeda(valorAnterior)})
          </span>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-borda pt-3 text-sm">
        <Dado rotulo="Vencimento" valor={formatarData(conta.vencimento)} />
        <Dado rotulo="Quem paga" valor={nomeDoResponsavel(conta.responsavelId, membros) ?? '-'} />
        {conta.consumo !== undefined && conta.unidade && (
          <Dado rotulo="Consumo" valor={formatarConsumo(conta.consumo, conta.unidade)} />
        )}
        {conta.dataPagamento && <Dado rotulo="Pago em" valor={formatarData(conta.dataPagamento)} />}
        {conta.valorPago !== undefined && conta.valorPago !== conta.valor && (
          <Dado rotulo="Valor pago" valor={formatarMoeda(conta.valorPago)} />
        )}
      </dl>
    </Card>
  )
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-texto-sec">{rotulo}</dt>
      <dd className="valor font-medium">{valor}</dd>
    </div>
  )
}
