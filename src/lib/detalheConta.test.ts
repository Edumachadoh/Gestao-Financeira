import { describe, expect, it } from 'vitest'
import { gerarHistorico } from '../services/provisorio/historico'
import { decomporVariacao, formatarConsumo, serieDaConta } from './detalheConta'

const contas = gerarHistorico()
const luzDez = contas.find((c) => c.id === '2026-12-luz')!

describe('decomporVariacao (exemplo da especificação)', () => {
  it('novembro 214 kWh / R$ 188,40 → dezembro 260 kWh / R$ 248,70', () => {
    const d = decomporVariacao({ valor: 188.4, consumo: 214 }, { valor: 248.7, consumo: 260 })!
    expect(d.efeitoConsumo).toBe(40.5)
    expect(d.efeitoTarifa).toBe(19.8)
    expect(d.tarifaAnterior).toBeCloseTo(0.88, 2)
    expect(d.tarifaAtual).toBeCloseTo(0.9565, 4)
  })
  it('as parcelas sempre somam a diferença exata', () => {
    const d = decomporVariacao({ valor: 99.99, consumo: 13 }, { valor: 87.31, consumo: 11.7 })!
    expect(Math.round((d.efeitoConsumo + d.efeitoTarifa) * 100)).toBe(8731 - 9999)
  })
  it('sem consumo nos dois meses, não decompõe', () => {
    expect(decomporVariacao({ valor: 100 }, { valor: 120, consumo: 10 })).toBeNull()
  })
})

describe('serieDaConta', () => {
  it('últimos 6 meses da luz, do mais antigo ao atual, com consumo', () => {
    const s = serieDaConta(contas, luzDez)
    expect(s.map((p) => p.mes)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
    expect(s.at(-1)).toEqual({ mes: '2026-12', valor: 248.7, consumo: 260 })
  })
})

describe('formatarConsumo', () => {
  it('kWh inteiro, m³ com uma casa', () => {
    expect(formatarConsumo(260, 'kWh')).toBe('260 kWh')
    expect(formatarConsumo(15.08, 'm³')).toBe('15,1 m³')
  })
})
