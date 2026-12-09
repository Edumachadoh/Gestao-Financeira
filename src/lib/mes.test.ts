import { describe, expect, it } from 'vitest'
import { ehMesValido, mesDaData, nomeCurtoDoMes, nomeDoMes, somarMeses } from './mes'

describe('mes', () => {
  it('extrai o mês de uma data', () => {
    expect(mesDaData('2026-12-10')).toBe('2026-12')
  })
  it('soma e subtrai meses, inclusive na virada do ano', () => {
    expect(somarMeses('2026-12', 1)).toBe('2027-01')
    expect(somarMeses('2026-01', -1)).toBe('2025-12')
    expect(somarMeses('2026-06', -17)).toBe('2025-01')
  })
  it('escreve o nome do mês', () => {
    expect(nomeDoMes('2026-03')).toBe('Março de 2026')
  })
  it('abrevia o nome do mês para eixos', () => {
    expect(nomeCurtoDoMes('2026-03')).toBe('mar')
    expect(nomeCurtoDoMes('2027-01', true)).toBe('jan/27')
  })
  it('valida o formato AAAA-MM', () => {
    expect(ehMesValido('2026-12')).toBe(true)
    expect(ehMesValido('2026-13')).toBe(false)
    expect(ehMesValido('2026-1')).toBe(false)
    expect(ehMesValido(null)).toBe(false)
  })
})
