import type { Conta, MesISO, UnidadeConsumo } from '../types'
import { chaveSerie } from './anomalia'
import { somarMeses } from './mes'
import { somarReais } from './moeda'

export interface PontoSerie {
  mes: MesISO
  valor: number
  /** Só quando todas as contas do mês têm consumo informado (senão a soma mentiria). */
  consumo?: number
}

/**
 * Histórico de "a mesma conta" (mesma série: luz, a categoria Academia, a Faxina de Outros)
 * nos N meses que terminam no mês da conta. Meses sem a conta ficam de fora (não viram zero:
 * zero no gráfico de consumo pareceria "não gastei nada").
 */
export function serieDaConta(contas: Conta[], conta: Conta, meses = 6): PontoSerie[] {
  const chave = chaveSerie(conta)
  const inicio = somarMeses(conta.competencia, 1 - meses)
  const porMes = new Map<MesISO, Conta[]>()
  for (const c of contas) {
    if (chaveSerie(c) !== chave || c.competencia < inicio || c.competencia > conta.competencia) continue
    porMes.set(c.competencia, [...(porMes.get(c.competencia) ?? []), c])
  }
  return [...porMes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, lista]) => {
      const comConsumo = lista.every((c) => c.consumo !== undefined)
      return {
        mes,
        valor: somarReais(lista.map((c) => c.valor)),
        ...(comConsumo ? { consumo: lista.reduce((s, c) => s + c.consumo!, 0) } : {}),
      }
    })
}

export interface Decomposicao {
  tarifaAnterior: number
  tarifaAtual: number
  /** Quanto da diferença veio de gastar mais (ou menos) kWh/m³, pela tarifa antiga. */
  efeitoConsumo: number
  /** Quanto veio do preço por unidade ter mudado, sobre o consumo novo. */
  efeitoTarifa: number
}

/**
 * "Por que a conta subiu?": separa a diferença em efeito do consumo e efeito da tarifa
 * (regra da especificação):
 *   efeitoConsumo = (consumoAtual − consumoAnterior) × tarifaAnterior
 *   efeitoTarifa  = consumoAtual × (tarifaAtual − tarifaAnterior)
 *   tarifa = valor ÷ consumo
 * As duas parcelas somam exatamente a diferença. Para os centavos arredondados também
 * fecharem, a tarifa é calculada como "diferença − efeito do consumo" (em centavos);
 * senão a tela poderia mostrar 40,50 + 19,81 = 60,30.
 * Sem consumo nos dois meses não dá para separar: devolve null.
 */
export function decomporVariacao(
  anterior: { valor: number; consumo?: number },
  atual: { valor: number; consumo?: number },
): Decomposicao | null {
  if (!anterior.consumo || !atual.consumo) return null
  const tarifaAnterior = anterior.valor / anterior.consumo
  const tarifaAtual = atual.valor / atual.consumo
  const diferencaCentavos = Math.round(atual.valor * 100) - Math.round(anterior.valor * 100)
  const consumoCentavos = Math.round((atual.consumo - anterior.consumo) * tarifaAnterior * 100)
  return {
    tarifaAnterior,
    tarifaAtual,
    efeitoConsumo: consumoCentavos / 100,
    efeitoTarifa: (diferencaCentavos - consumoCentavos) / 100,
  }
}

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const umDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** 260 → "260 kWh"; 15.08 → "15,1 m³". kWh é sempre inteiro na fatura; m³ costuma ter decimal. */
export function formatarConsumo(valor: number, unidade: UnidadeConsumo): string {
  return `${(unidade === 'kWh' ? inteiro : umDecimal).format(valor)} ${unidade}`
}
