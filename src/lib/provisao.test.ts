import { describe, expect, it } from 'vitest'
import { PROVISOES_INICIAIS } from '../services/provisorio/provisoes'
import type { Provisao } from '../types'
import {
  formDeProvisao,
  guardar,
  guardarPorMes,
  mesesParaGuardar,
  situacao,
  totalPorMes,
  validarNovaProvisao,
  type FormNovaProvisao,
} from './provisao'

const HOJE = '2026-12-02'
const p = (parcial: Partial<Provisao>): Provisao => ({
  id: 'p',
  nome: 'X',
  valorTotal: 100,
  vencimento: '2027-03-15',
  valorGuardado: 0,
  ...parcial,
})

describe('mesesParaGuardar', () => {
  it('conta o mês atual', () => {
    expect(mesesParaGuardar(HOJE, '2027-01-31')).toBe(2)
    expect(mesesParaGuardar(HOJE, '2026-12-20')).toBe(1)
    expect(mesesParaGuardar(HOJE, '2026-11-30')).toBe(0)
  })
})

describe('guardarPorMes', () => {
  it('bate com a especificação: R$ 286,00 por mês no total', () => {
    const valores = PROVISOES_INICIAIS.map((x) => [x.nome, guardarPorMes(x, HOJE)])
    expect(valores).toEqual([
      ['Material escolar', 150],
      ['IPTU', 80],
      ['IPVA', 56],
    ])
    expect(totalPorMes(PROVISOES_INICIAIS, HOJE)).toBe(286)
  })
  it('arredonda o centavo para cima, para não faltar no vencimento', () => {
    // R$ 100 em 3 meses: 33,34 (e não 33,33, que somaria 99,99).
    expect(guardarPorMes(p({ valorTotal: 100, vencimento: '2027-02-10' }), HOJE)).toBe(33.34)
  })
  it('vence neste mês ou já venceu: guarda tudo o que falta, sem dividir por zero', () => {
    expect(guardarPorMes(p({ valorTotal: 100, valorGuardado: 40, vencimento: '2026-12-20' }), HOJE)).toBe(60)
    expect(guardarPorMes(p({ valorTotal: 100, valorGuardado: 40, vencimento: '2026-10-01' }), HOJE)).toBe(60)
  })
  it('completa: não precisa guardar mais nada', () => {
    expect(guardarPorMes(p({ valorGuardado: 100 }), HOJE)).toBe(0)
  })
})

describe('situacao e guardar', () => {
  it('identifica completa, vencida e guardando', () => {
    expect(situacao(p({ valorGuardado: 100 }), HOJE)).toBe('completa')
    expect(situacao(p({ vencimento: '2026-11-30' }), HOJE)).toBe('vencida')
    expect(situacao(p({}), HOJE)).toBe('guardando')
  })
  it('guardar soma sem erro de centavos e "desfazer" (valor negativo) nunca deixa negativo', () => {
    expect(guardar(p({ valorGuardado: 0.1 }), 0.2).valorGuardado).toBe(0.3)
    expect(guardar(p({ valorGuardado: 10 }), -50).valorGuardado).toBe(0)
  })
})

describe('validarNovaProvisao', () => {
  const ok: FormNovaProvisao = { nome: ' IPVA ', valorCentavos: 84000, vencimento: '2027-03-15', guardadoCentavos: null }

  it('monta a provisão com guardado zero quando não informado', () => {
    expect(validarNovaProvisao(ok, HOJE)).toEqual({
      ok: true,
      dados: { nome: 'IPVA', valorTotal: 840, vencimento: '2027-03-15', valorGuardado: 0 },
    })
  })
  it('recusa data passada e guardado maior que o total', () => {
    const r = validarNovaProvisao({ ...ok, vencimento: '2026-03-15', guardadoCentavos: 90000 }, HOJE)
    expect(!r.ok && Object.keys(r.erros).sort()).toEqual(['guardado', 'vencimento'])
  })
  it('na edição, aceita manter a data antiga de uma provisão já vencida, mas não uma data passada nova', () => {
    const vencida = { ...ok, vencimento: '2026-11-30' }
    expect(validarNovaProvisao(vencida, HOJE, '2026-11-30').ok).toBe(true)
    expect(validarNovaProvisao({ ...ok, vencimento: '2026-10-01' }, HOJE, '2026-11-30').ok).toBe(false)
  })
  it('formDeProvisao e validação fazem o caminho de volta sem perder nada', () => {
    const original = PROVISOES_INICIAIS[2]!
    const r = validarNovaProvisao(formDeProvisao(original), HOJE, original.vencimento)
    expect(r.ok && r.dados).toEqual({
      nome: original.nome,
      valorTotal: original.valorTotal,
      vencimento: original.vencimento,
      valorGuardado: original.valorGuardado,
    })
  })
  it('exige nome, valor e vencimento', () => {
    const r = validarNovaProvisao({ nome: '', valorCentavos: null, vencimento: '', guardadoCentavos: null }, HOJE)
    expect(!r.ok && Object.keys(r.erros).sort()).toEqual(['nome', 'valor', 'vencimento'])
  })
})
