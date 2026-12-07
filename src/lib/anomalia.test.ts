import { describe, expect, it } from 'vitest'
import { gerarHistorico } from '../services/provisorio/historico'
import type { Conta } from '../types'
import { desvioPadrao, detectarAnomalias, ehAnomalia, media, variacaoPercentual } from './anomalia'

describe('estatística', () => {
  it('média e desvio-padrão amostral', () => {
    expect(media([2, 4, 4, 4, 5, 5, 7, 9])).toBe(5)
    // Amostral: √(32 / 7) ≈ 2,138 (o populacional seria 2).
    expect(desvioPadrao([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3)
    expect(desvioPadrao([5])).toBe(0)
  })
})

describe('ehAnomalia', () => {
  it('é anomalia só acima de média + 2 desvios', () => {
    const hist = [100, 102, 98, 101, 99, 100] // média 100, desvio ≈ 1,41
    expect(ehAnomalia(102.8, hist)).toBe(false)
    expect(ehAnomalia(103, hist)).toBe(true)
  })
  it('valor igual a um histórico constante não é anomalia (aluguel sempre 950)', () => {
    expect(ehAnomalia(950, [950, 950, 950, 950, 950, 950])).toBe(false)
  })
  it('não julga com menos de 3 meses de histórico', () => {
    expect(ehAnomalia(1000, [100, 100])).toBe(false)
  })
})

describe('variacaoPercentual', () => {
  it('luz: 188,40 → 248,70 = 32%', () => {
    expect(variacaoPercentual(248.7, 188.4)).toBe(32)
  })
})

describe('detectarAnomalias', () => {
  it('em dezembro do histórico de exemplo, só a luz fica fora do padrão (+32%)', () => {
    const r = detectarAnomalias(gerarHistorico(), '2026-12')
    expect(r.map((a) => [a.conta.tipo, a.valorAnterior, a.variacao])).toEqual([['luz', 188.4, 32]])
  })

  it('vale para todas as contas do mês e ordena pela maior alta', () => {
    const contas = gerarHistorico()
    // Uma conta "Outros" com histórico (Faxina todo mês a R$ 150) que dobrou em dezembro.
    for (const m of ['07', '08', '09', '10', '11']) {
      contas.push({ ...contas[0]!, id: `faxina-${m}`, tipo: 'outros', descricao: 'Faxina', competencia: `2026-${m}`, valor: 150 })
    }
    contas.push({ ...contas[0]!, id: 'faxina-12', tipo: 'outros', descricao: 'faxina ', competencia: '2026-12', valor: 300 })

    const r = detectarAnomalias(contas, '2026-12')
    expect(r.map((a) => [a.conta.id, a.variacao])).toEqual([
      ['faxina-12', 100],
      ['2026-12-luz', 32],
    ])
  })

  it('ignora contas a confirmar (o valor ainda é só sugestão)', () => {
    const base = (mes: string, valor: number, status: Conta['status'] = 'paga'): Conta => ({
      id: mes,
      tipo: 'internet',
      competencia: mes,
      valor,
      vencimento: `${mes}-15`,
      responsavelId: 'm1',
      status,
      recorrente: true,
    })
    const contas = [
      base('2026-06', 100),
      base('2026-07', 100),
      base('2026-08', 100),
      base('2026-09', 500, 'a_confirmar'),
    ]
    expect(detectarAnomalias(contas, '2026-09')).toEqual([])
  })
})
