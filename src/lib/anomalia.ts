import type { Conta, MesISO } from '../types'
import { somarMeses } from './mes'
import { somarReais } from './moeda'
import { normalizarTexto } from './texto'

export function media(valores: number[]): number {
  return valores.reduce((a, b) => a + b, 0) / valores.length
}

/**
 * Desvio-padrão AMOSTRAL (divide por n − 1), como combinado no ponto 7.
 * Com poucos meses de histórico, o populacional (÷ n) subestima a variação e geraria
 * alertas demais.
 */
export function desvioPadrao(valores: number[]): number {
  if (valores.length < 2) return 0
  const m = media(valores)
  const somaQuadrados = valores.reduce((s, v) => s + (v - m) ** 2, 0)
  return Math.sqrt(somaQuadrados / (valores.length - 1))
}

/** Mínimo de meses de histórico para a regra valer. Com 1 ou 2 meses, o desvio não diz nada. */
export const MIN_MESES_HISTORICO = 3

/**
 * Regra da especificação: o valor é anômalo se passar da média dos meses anteriores
 * + 2 desvios-padrão. O `historico` NÃO inclui o mês avaliado (ponto 7): se incluísse,
 * o próprio valor alto puxaria a média para cima e esconderia o problema.
 */
export function ehAnomalia(valor: number, historico: number[]): boolean {
  if (historico.length < MIN_MESES_HISTORICO) return false
  return valor > media(historico) + 2 * desvioPadrao(historico)
}

/**
 * Identifica "a mesma conta" em meses diferentes: a luz de novembro e a de dezembro,
 * a categoria "Academia" de cada mês, a "Faxina" lançada em Outros...
 */
export function chaveSerie(conta: Pick<Conta, 'tipo' | 'categoriaId' | 'descricao'>): string {
  if (conta.tipo === 'personalizada') return `cat:${conta.categoriaId}`
  if (conta.tipo === 'outros') return `outros:${normalizarTexto(conta.descricao ?? '')}`
  return conta.tipo
}

/** Variação percentual inteira: 248,70 sobre 188,40 → 32. */
export function variacaoPercentual(atual: number, anterior: number): number {
  return Math.round((atual / anterior - 1) * 100)
}

export interface Anomalia {
  conta: Conta
  /** Valor da mesma conta no mês anterior, se houver. */
  valorAnterior?: number
  /** % em relação ao mês anterior (para o texto do alerta). */
  variacao?: number
}

/** Quantos meses para trás a média olha. */
export const JANELA_MESES = 6

/**
 * Contas do mês que vieram fora do padrão. Recebe as contas do mês e dos 6 anteriores.
 * Vale para TODAS as contas: tipos padrão, categorias da família e "Outros" (pela descrição).
 * Contas "a confirmar" ficam de fora: o valor delas ainda é só uma sugestão.
 * Ordem: maior alta em relação ao mês anterior primeiro; sem mês anterior, por último.
 */
export function detectarAnomalias(contas: Conta[], mes: MesISO): Anomalia[] {
  const inicio = somarMeses(mes, -JANELA_MESES)
  const mesAnterior = somarMeses(mes, -1)

  // Valor por série e mês (somando, caso a mesma conta tenha 2 lançamentos no mês).
  const porSerie = new Map<string, Map<MesISO, number[]>>()
  for (const c of contas) {
    if (c.competencia < inicio || c.competencia >= mes) continue
    const serie = porSerie.get(chaveSerie(c)) ?? new Map<MesISO, number[]>()
    serie.set(c.competencia, [...(serie.get(c.competencia) ?? []), c.valor])
    porSerie.set(chaveSerie(c), serie)
  }

  return contas
    .filter((c) => c.competencia === mes && c.status !== 'a_confirmar')
    .flatMap((conta) => {
      const serie = porSerie.get(chaveSerie(conta))
      if (!serie) return []
      const historico = [...serie.values()].map(somarReais)
      if (!ehAnomalia(conta.valor, historico)) return []
      const anterior = serie.get(mesAnterior)
      const valorAnterior = anterior ? somarReais(anterior) : undefined
      return [
        {
          conta,
          valorAnterior,
          variacao: valorAnterior ? variacaoPercentual(conta.valor, valorAnterior) : undefined,
        },
      ]
    })
    .sort((a, b) => (b.variacao ?? -Infinity) - (a.variacao ?? -Infinity))
}
