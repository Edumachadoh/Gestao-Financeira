import { describe, expect, it } from 'vitest'
import { saudacao } from './saudacao'

describe('saudacao', () => {
  it('muda conforme a hora', () => {
    expect(saudacao(4)).toBe('Boa noite')
    expect(saudacao(5)).toBe('Bom dia')
    expect(saudacao(11)).toBe('Bom dia')
    expect(saudacao(12)).toBe('Boa tarde')
    expect(saudacao(18)).toBe('Boa noite')
  })
})
