import { describe, expect, it } from 'vitest'
import { gerarHistorico, HOJE } from '../services/provisorio/historico'
import { contarAtrasos, marcasDoEixo, mesesDoPeriodo, participacaoPorTipo, totaisMensais, totalMultasEJuros } from './analises'
import { percentualComprometido } from './comprometimento'
import { preverProximoMes } from './previsao'

const contas = gerarHistorico()
const meses12 = mesesDoPeriodo('2026-12', 12)
const doPeriodo = contas.filter((c) => meses12.includes(c.competencia))

describe('período e totais', () => {
  it('os 12 meses terminam no mês atual', () => {
    expect(meses12[0]).toBe('2026-01')
    expect(meses12.at(-1)).toBe('2026-12')
    expect(mesesDoPeriodo('2026-12', 24)[0]).toBe('2025-01')
  })
  it('totais mensais de 2026 batem com a especificação', () => {
    expect(totaisMensais(contas, meses12).map((t) => t.total)).toEqual([
      1712, 1690, 1655, 1688, 1702, 1795, 1868, 1854, 1760, 1731, 1749, 1842.3,
    ])
  })
  it('mês sem contas aparece com zero', () => {
    expect(totaisMensais([], ['2026-01'])).toEqual([{ mes: '2026-01', total: 0 }])
  })
})

describe('marcasDoEixo', () => {
  it('usa passos redondos e cobre o maior valor', () => {
    expect(marcasDoEixo(1868)).toEqual([0, 500, 1000, 1500, 2000])
    expect(marcasDoEixo(320)).toEqual([0, 100, 200, 300, 400])
    expect(marcasDoEixo(0)).toEqual([0])
  })
})

describe('preverProximoMes', () => {
  it('previsão de janeiro = média de out, nov e dez = R$ 1.774,10', () => {
    expect(preverProximoMes([1760, 1731, 1749, 1842.3])).toBe(1774.1)
  })
  it('sem 3 meses de histórico, não prevê', () => {
    expect(preverProximoMes([100, 200])).toBeNull()
  })
})

describe('percentualComprometido', () => {
  it('total ÷ renda, só com renda informada', () => {
    expect(percentualComprometido(1842.3, 4200)).toBeCloseTo(0.4386, 4)
    expect(percentualComprometido(1842.3, undefined)).toBeNull()
    expect(percentualComprometido(1842.3, 0)).toBeNull()
  })
})

describe('atrasos e multas em 12 meses', () => {
  it('3 pagas com atraso + o gás em aberto; R$ 11,70 de multas e juros', () => {
    expect(contarAtrasos(doPeriodo, HOJE)).toEqual({ pagasComAtraso: 3, emAberto: 1, total: 4 })
    expect(totalMultasEJuros(doPeriodo)).toBe(11.7)
  })
})

describe('participacaoPorTipo', () => {
  it('ordena do maior para o menor e as frações somam 1', () => {
    const p = participacaoPorTipo(doPeriodo, [])
    expect(p[0]).toMatchObject({ chave: 'aluguel', nome: 'Aluguel', total: 11400, ultimaContaId: '2026-12-aluguel' })
    expect(p.map((x) => x.total)).toEqual([...p.map((x) => x.total)].sort((a, b) => b - a))
    expect(p.reduce((s, x) => s + x.fracao, 0)).toBeCloseTo(1, 10)
  })
})
