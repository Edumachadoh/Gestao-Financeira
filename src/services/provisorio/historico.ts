/*
 * Histórico de exemplo: jan/2025–dez/2026. 2026 segue a especificação; 2025 existe para o
 * filtro de 24 meses das Análises (ponto 6 das decisões).
 *
 * 2026:
 * - Totais mensais: 1712, 1690, 1655, 1688, 1702, 1795, 1868, 1854, 1760, 1731, 1749, 1842,30.
 * - Fixas todo mês: aluguel 950,00 + condomínio 210,00 + internet 99,90 + celular 70,80
 *   + streaming 39,90 = 1.370,60. O resto do total é luz + água + gás.
 * - Luz = kWh × tarifa de novembro (188,40 ÷ 214 kWh ≈ R$ 0,88), até novembro. Em dezembro
 *   o consumo e a tarifa sobem (260 kWh, R$ 248,70). Com os valores abaixo, dezembro fica
 *   acima da média dos 6 meses anteriores + 2 desvios-padrão, como a regra de anomalia pede.
 * - Gás é mais caro no inverno (jun–ago: banho quente).
 * - 3 atrasos pagos com multa e juros (mar/luz, jul/gás, set/internet), para as Análises.
 *
 * 2025: o mesmo padrão, antes dos reajustes de 2026 (aluguel 900, condomínio 195, tarifa de
 * luz R$ 0,82, água e gás um pouco mais baratos). Tudo pago, com 2 atrasos (mai/água, out/luz).
 *
 * O arquivo historico.test.ts confere esses números.
 */
import { somarMeses } from '../../lib/mes'
import type { Conta, MesISO, TipoConta } from '../../types'

export const HOJE = '2026-12-02'

const ANA = 'm1'
const CARLOS = 'm2'

interface Variaveis {
  kwh: number
  luz: number
  agua: number
  gas: number
}

/** Valores que mudam mês a mês em 2026. luz já é kWh × tarifa, arredondado. */
const VARIAVEIS_2026: Record<number, Variaveis> = {
  1: { kwh: 205, luz: 180.48, agua: 88, gas: 72.92 },
  2: { kwh: 198, luz: 174.31, agua: 85, gas: 60.09 },
  3: { kwh: 180, luz: 158.47, agua: 80, gas: 45.93 },
  4: { kwh: 190, luz: 167.27, agua: 84, gas: 66.13 },
  5: { kwh: 195, luz: 171.67, agua: 86, gas: 73.73 },
  6: { kwh: 210, luz: 184.88, agua: 90, gas: 149.52 },
  7: { kwh: 225, luz: 198.08, agua: 96, gas: 203.32 },
  8: { kwh: 220, luz: 193.68, agua: 95, gas: 194.72 },
  9: { kwh: 205, luz: 180.48, agua: 92, gas: 116.92 },
  10: { kwh: 200, luz: 176.07, agua: 90, gas: 94.33 },
  11: { kwh: 214, luz: 188.4, agua: 96, gas: 94 },
  12: { kwh: 260, luz: 248.7, agua: 98, gas: 125 },
}

const arred2 = (n: number) => Math.round(n * 100) / 100
const arred1 = (n: number) => Math.round(n * 10) / 10

/** 2025 derivado de 2026: mesmo consumo, preços menores. Dezembro/2025 sem o pico de 2026. */
function variaveis2025(m: number): Variaveis {
  const base = VARIAVEIS_2026[m === 12 ? 11 : m]!
  return { kwh: base.kwh, luz: arred2(base.kwh * 0.82), agua: base.agua - 6, gas: arred2(base.gas * 0.9) }
}

const FIXAS: Record<number, Record<'aluguel' | 'condominio' | 'internet' | 'celular' | 'streaming', number>> = {
  2025: { aluguel: 900, condominio: 195, internet: 99.9, celular: 65.9, streaming: 34.9 },
  2026: { aluguel: 950, condominio: 210, internet: 99.9, celular: 70.8, streaming: 39.9 },
}

/** Atrasos: a conta foi paga depois do vencimento, com multa e juros. */
const ATRASOS: Partial<Record<string, { pagoEm: string; multa: number }>> = {
  '2025-05-agua': { pagoEm: '2025-05-20', multa: 1.9 },
  '2025-10-luz': { pagoEm: '2025-10-17', multa: 3.5 },
  '2026-03-luz': { pagoEm: '2026-03-14', multa: 3.2 },
  '2026-07-gas': { pagoEm: '2026-07-03', multa: 6.1 },
  '2026-09-internet': { pagoEm: '2026-09-20', multa: 2.4 },
}

function dia(mes: MesISO, d: number) {
  return `${mes}-${String(d).padStart(2, '0')}`
}

function contasDoMes(ano: number, m: number): Conta[] {
  const mes = `${ano}-${String(m).padStart(2, '0')}`
  const v = ano === 2026 ? VARIAVEIS_2026[m]! : variaveis2025(m)
  const f = FIXAS[ano]!
  const base = (tipo: TipoConta, valor: number, vencimento: string, responsavelId: string): Conta => ({
    id: `${mes}-${tipo}`,
    tipo,
    competencia: mes,
    valor,
    vencimento,
    responsavelId,
    status: 'paga',
    recorrente: true,
  })

  const contas: Conta[] = [
    base('aluguel', f.aluguel, dia(mes, 5), ANA),
    base('condominio', f.condominio, dia(mes, 10), ANA),
    base('internet', f.internet, dia(mes, 15), CARLOS),
    base('celular', f.celular, dia(mes, 12), CARLOS),
    base('streaming', f.streaming, dia(mes, 7), CARLOS),
    { ...base('luz', v.luz, dia(mes, 10), ANA), consumo: v.kwh, unidade: 'kWh' },
    // Consumo de água e gás estimado pelo valor (≈ R$ 6,50/m³ e R$ 7,80/m³), só para ser plausível.
    { ...base('agua', v.agua, dia(mes, 8), CARLOS), consumo: arred1(v.agua / 6.5), unidade: 'm³' },
    // O gás do mês vence no dia 28 do mês anterior (por isso o de dezembro venceu em 28/11).
    { ...base('gas', v.gas, dia(somarMeses(mes, -1), 28), ANA), consumo: arred1(v.gas / 7.8), unidade: 'm³' },
  ]

  return contas.map((c) => {
    if (mes === '2026-12') return dezembro(c)
    const atraso = ATRASOS[c.id]
    if (atraso) return { ...c, dataPagamento: atraso.pagoEm, valorPago: arred2(c.valor + atraso.multa) }
    return { ...c, dataPagamento: c.vencimento, valorPago: c.valor }
  })
}

/**
 * Dezembro/2026 (o mês "atual" do mock, com hoje = 02/12):
 * pagas em 01/12: aluguel, água, celular, streaming · pendentes: gás (atrasado), luz ·
 * a confirmar: internet e condomínio (geradas pela recorrência, valor sugerido = mês passado).
 */
function dezembro(c: Conta): Conta {
  switch (c.tipo) {
    case 'aluguel':
    case 'agua':
    case 'celular':
    case 'streaming':
      return { ...c, dataPagamento: '2026-12-01', valorPago: c.valor }
    case 'internet':
    case 'condominio':
      return { ...c, status: 'a_confirmar' }
    default:
      // gás e luz: gravadas como pendentes; "atrasada" é calculada pela data (statusAtual).
      return { ...c, status: 'pendente' }
  }
}

export function gerarHistorico(): Conta[] {
  return [2025, 2026].flatMap((ano) => Array.from({ length: 12 }, (_, i) => contasDoMes(ano, i + 1)).flat())
}
