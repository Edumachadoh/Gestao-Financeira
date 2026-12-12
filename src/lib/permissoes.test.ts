import { describe, expect, it } from 'vitest'
import type { Membro } from '../types'
import { ehAdministrador, podeExcluirConta, podeRemover, responsavelDaNovaConta } from './permissoes'

const ana: Membro = { id: 'm1', nome: 'Ana', papel: 'administrador', email: 'ana@exemplo.com' }
const carlos: Membro = { id: 'm2', nome: 'Carlos', papel: 'membro', email: 'carlos@exemplo.com' }
const membros = [ana, carlos]

describe('responsavelDaNovaConta', () => {
  it('administrador cadastra no nome de outra pessoa', () => {
    expect(responsavelDaNovaConta(ana, 'm2', membros)).toBe('m2')
  })
  it('membro comum sempre cadastra no próprio nome, mesmo se tentar outro', () => {
    expect(responsavelDaNovaConta(carlos, 'm1', membros)).toBe('m2')
  })
  it('id desconhecido ou de quem saiu volta para quem está cadastrando', () => {
    expect(responsavelDaNovaConta(ana, 'xyz', membros)).toBe('m1')
    expect(responsavelDaNovaConta(ana, 'm2', [ana, { ...carlos, removido: true }])).toBe('m1')
  })
  it('podeRemover: só administrador, nunca a si mesmo nem quem já saiu', () => {
    expect(podeRemover(ana, carlos)).toBe(true)
    expect(podeRemover(ana, ana)).toBe(false)
    expect(podeRemover(carlos, ana)).toBe(false)
    expect(podeRemover(ana, { ...carlos, removido: true })).toBe(false)
  })
  it('ehAdministrador', () => {
    expect(ehAdministrador(ana)).toBe(true)
    expect(ehAdministrador(carlos)).toBe(false)
    expect(ehAdministrador(undefined)).toBe(false)
  })
})

describe('podeExcluirConta', () => {
  it('membro comum pode sair', () => {
    expect(podeExcluirConta(carlos, membros).ok).toBe(true)
  })
  it('único administrador com outras pessoas na casa não pode', () => {
    expect(podeExcluirConta(ana, membros).ok).toBe(false)
  })
  it('convite pendente de administrador não conta como outro administrador', () => {
    const convidada: Membro = { id: 'm3', nome: 'Bia', papel: 'administrador', email: 'bia@x.com', convitePendente: true }
    expect(podeExcluirConta(ana, [...membros, convidada]).ok).toBe(false)
  })
  it('administrador sozinho na casa pode sair', () => {
    expect(podeExcluirConta(ana, [ana]).ok).toBe(true)
  })
})
