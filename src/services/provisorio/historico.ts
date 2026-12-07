/*
 * Histórico de exemplo: jan–dez/2026, coerente com a especificação.
 * - Totais mensais: 1712, 1690, 1655, 1688, 1702, 1795, 1868, 1854, 1760, 1731, 1749, 1842,30.
 * - Fixas todo mês: aluguel 950,00 + condomínio 210,00 + internet 99,90 + celular 70,80
 *   + streaming 39,90 = 1.370,60. O resto do total é luz + água + gás.
 * - Luz = kWh × tarifa de novembro (188,40 ÷ 214 kWh ≈ R$ 0,88), até novembro. Em dezembro
 *   o consumo e a tarifa sobem (260 kWh, R$ 248,70). Com os valores abaixo, dezembro fica
 *   acima da média dos 6 meses anteriores + 2 desvios-padrão, como a regra de anomalia pede.
 * - Gás é mais caro no inverno (jun–ago: banho quente).
 * - 3 atrasos pagos com multa e juros (mar/luz, jul/gás, set/internet), para as Análises.
 * O arquivo historico.test.ts confere todos esses números.
 */
import { somarMeses } from '../../lib/mes'
import type { Conta, MesISO, TipoConta } from '../../types'

export const HOJE = '2026-12-02'

const ANA = 'm1'
const CARLOS = 'm2'

/** Valores que mudam mês a mês (jan–nov). luz já é kWh × tarifa, arredondado. */
const VARIAVEIS: Record<number, { kwh: number; luz: number; agua: number; gas: number }> = {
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

/** Atrasos: a conta foi paga depois do vencimento, com multa e juros. */
const ATRASOS: Partial<Record<string, { pagoEm: string; multa: number }>> = {
  '2026-03-luz': { pagoEm: '2026-03-14', multa: 3.2 },
  '2026-07-gas': { pagoEm: '2026-07-03', multa: 6.1 },
  '2026-09-internet': { pagoEm: '2026-09-20', multa: 2.4 },
}

function dia(mes: MesISO, d: number) {
  return `${mes}-${String(d).padStart(2, '0')}`
}

/** Preço aproximado do m³, só para gerar um consumo plausível a partir do valor. */
const arred1 = (n: number) => Math.round(n * 10) / 10

function contasDoMes(m: number): Conta[] {
  const mes = `2026-${String(m).padStart(2, '0')}`
  const v = VARIAVEIS[m]!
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
    base('aluguel', 950, dia(mes, 5), ANA),
    base('condominio', 210, dia(mes, 10), ANA),
    base('internet', 99.9, dia(mes, 15), CARLOS),
    base('celular', 70.8, dia(mes, 12), CARLOS),
    base('streaming', 39.9, dia(mes, 7), CARLOS),
    { ...base('luz', v.luz, dia(mes, 10), ANA), consumo: v.kwh, unidade: 'kWh' },
    { ...base('agua', v.agua, dia(mes, 8), CARLOS), consumo: arred1(v.agua / 6.5), unidade: 'm³' },
    // O gás do mês vence no dia 28 do mês anterior (por isso o de dezembro venceu em 28/11).
    { ...base('gas', v.gas, dia(somarMeses(mes, -1), 28), ANA), consumo: arred1(v.gas / 7.8), unidade: 'm³' },
  ]

  return contas.map((c) => {
    if (m === 12) return dezembro(c)
    const atraso = ATRASOS[c.id]
    if (atraso) return { ...c, dataPagamento: atraso.pagoEm, valorPago: Math.round((c.valor + atraso.multa) * 100) / 100 }
    return { ...c, dataPagamento: c.vencimento, valorPago: c.valor }
  })
}

/**
 * Dezembro (o mês "atual" do mock, com hoje = 02/12):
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
  return Array.from({ length: 12 }, (_, i) => contasDoMes(i + 1)).flat()
}
