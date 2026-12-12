import { describe, expect, it } from 'vitest'
import type { Membro } from '../types'
import { nomeDoResponsavel, pessoasUsandoOApp, validarCasa, validarConvite } from './casa'

const ana: Membro = { id: 'm1', nome: 'Ana', papel: 'administrador', email: 'ana@exemplo.com' }
const carlos: Membro = { id: 'm2', nome: 'Carlos', papel: 'membro', email: 'carlos@exemplo.com', removido: true }
const bia: Membro = { id: 'm3', nome: 'Bia', papel: 'membro', email: 'bia@exemplo.com', convitePendente: true }
const membros = [ana, carlos, bia]

describe('pessoas da casa', () => {
  it('conta só quem entrou no app e não saiu', () => {
    expect(pessoasUsandoOApp(membros)).toBe(1)
    expect(pessoasUsandoOApp([ana, { ...bia, convitePendente: false }])).toBe(2)
  })
  it('conta de quem saiu continua no nome, com "(saiu)"', () => {
    expect(nomeDoResponsavel('m1', membros)).toBe('Ana')
    expect(nomeDoResponsavel('m2', membros)).toBe('Carlos (saiu)')
    expect(nomeDoResponsavel('x', membros)).toBeUndefined()
  })
})

describe('validarCasa', () => {
  it('limpa o nome e converte a renda de centavos', () => {
    expect(validarCasa({ nome: '  Casa  da Ana ', rendaCentavos: 420000 })).toEqual({
      ok: true,
      dados: { nome: 'Casa da Ana', rendaMensal: 4200 },
    })
  })
  it('renda vazia não vira zero', () => {
    const r = validarCasa({ nome: 'Casa', rendaCentavos: null })
    expect(r.ok && 'rendaMensal' in r.dados).toBe(false)
  })
  it('exige nome', () => {
    expect(validarCasa({ nome: '  ', rendaCentavos: null }).ok).toBe(false)
  })
})

describe('validarConvite', () => {
  it('aceita e padroniza o e-mail', () => {
    expect(validarConvite({ nome: ' Duda ', email: ' Duda@Exemplo.com ', papel: 'membro' }, membros)).toEqual({
      ok: true,
      dados: { nome: 'Duda', email: 'duda@exemplo.com', papel: 'membro' },
    })
  })
  it('recusa e-mail sem formato e e-mail de quem já está na casa', () => {
    const sem = validarConvite({ nome: 'Duda', email: 'duda.exemplo.com', papel: 'membro' }, membros)
    expect(!sem.ok && sem.erros.email).toMatch(/Confira/)
    const repetido = validarConvite({ nome: 'Ana 2', email: 'ANA@exemplo.com', papel: 'membro' }, membros)
    expect(!repetido.ok && repetido.erros.email).toMatch(/já faz parte/)
  })
  it('quem saiu pode ser convidado de novo', () => {
    expect(validarConvite({ nome: 'Carlos', email: 'carlos@exemplo.com', papel: 'membro' }, membros).ok).toBe(true)
  })
})
