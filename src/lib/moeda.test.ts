import { describe, expect, it } from 'vitest'
import { digitosParaCentavos, lerNumeroBR } from './moeda'
import { formatarCentavos, formatarData, formatarMoeda } from './formatacao'

describe('digitosParaCentavos', () => {
  it('usa só os dígitos, entrando pela direita', () => {
    expect(digitosParaCentavos('2')).toBe(2)
    expect(digitosParaCentavos('248,70')).toBe(24870)
    expect(digitosParaCentavos('R$ 1.842,30')).toBe(184230)
  })
  it('devolve null quando não há dígitos', () => {
    expect(digitosParaCentavos('')).toBeNull()
    expect(digitosParaCentavos('R$ ,')).toBeNull()
  })
  it('limita a 9 dígitos', () => {
    expect(digitosParaCentavos('12345678901')).toBe(123456789)
  })
})

describe('lerNumeroBR', () => {
  it('lê inteiros e decimais com vírgula', () => {
    expect(lerNumeroBR('260')).toBe(260)
    expect(lerNumeroBR(' 12,5 ')).toBe(12.5)
    expect(lerNumeroBR('1.250,5')).toBe(1250.5)
  })
  it('recusa texto que não é número', () => {
    expect(lerNumeroBR('')).toBeNull()
    expect(lerNumeroBR('abc')).toBeNull()
    expect(lerNumeroBR('12,5,3')).toBeNull()
    expect(lerNumeroBR('-3')).toBeNull()
  })
})

describe('formatação', () => {
  // \s cobre o espaço inseparável que o Intl coloca depois do "R$".
  it('formata moeda em BRL', () => {
    expect(formatarMoeda(1842.3)).toMatch(/^R\$\s1\.842,30$/)
  })
  it('formata centavos sem o símbolo', () => {
    expect(formatarCentavos(24870)).toBe('248,70')
    expect(formatarCentavos(5)).toBe('0,05')
  })
  it('formata data ISO como dd/mm/aaaa sem sofrer com fuso', () => {
    expect(formatarData('2026-12-10')).toBe('10/12/2026')
  })
})
