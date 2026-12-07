import { describe, expect, it } from 'vitest'
import type { Conta } from '../types'
import { confirmarConta, desfazerPagamento, multaEJuros, pagarConta, resumirMes, statusAtual } from './contasDoMes'

const conta = (parcial: Partial<Conta>): Conta => ({
  id: 'x',
  tipo: 'luz',
  competencia: '2026-12',
  valor: 100,
  vencimento: '2026-12-10',
  responsavelId: 'm1',
  status: 'pendente',
  recorrente: true,
  ...parcial,
})

describe('statusAtual', () => {
  it('calcula atrasada pela data, sem depender do que foi gravado', () => {
    expect(statusAtual(conta({ vencimento: '2026-11-28' }), '2026-12-02')).toBe('atrasada')
    expect(statusAtual(conta({ vencimento: '2026-12-02' }), '2026-12-02')).toBe('pendente')
    expect(statusAtual(conta({ status: 'a_confirmar', vencimento: '2026-11-01' }), '2026-12-02')).toBe('a_confirmar')
    expect(statusAtual(conta({ dataPagamento: '2026-12-01' }), '2026-12-02')).toBe('paga')
  })
})

describe('resumirMes', () => {
  it('soma sem erro de arredondamento e ignora outros meses', () => {
    const contas = [
      conta({ id: 'a', valor: 0.1 }),
      conta({ id: 'b', valor: 0.2, status: 'paga', dataPagamento: '2026-12-01' }),
      conta({ id: 'c', valor: 999, competencia: '2026-11' }),
    ]
    const r = resumirMes(contas, '2026-12', '2026-12-02')
    expect(r.totalPrevisto).toBe(0.3)
    expect(r.totalPago).toBe(0.2)
    expect(r.falta).toBe(0.1)
  })
})

describe('ações', () => {
  it('confirmar grava o valor conferido e vira conta a pagar', () => {
    expect(confirmarConta(conta({ status: 'a_confirmar' }), 105.5)).toMatchObject({ valor: 105.5, status: 'pendente' })
  })
  it('pagar e desfazer voltam ao estado anterior', () => {
    const paga = pagarConta(conta({}), '2026-12-02')
    expect(paga).toMatchObject({ status: 'paga', dataPagamento: '2026-12-02', valorPago: 100 })
    const desfeita = desfazerPagamento(paga)
    expect(desfeita.status).toBe('pendente')
    expect('dataPagamento' in desfeita || 'valorPago' in desfeita).toBe(false)
  })
  it('pagar atrasada com valor maior registra a multa sem mudar o valor da fatura', () => {
    const paga = pagarConta(conta({ valor: 125, vencimento: '2026-11-28' }), '2026-12-02', 131.1)
    expect(paga).toMatchObject({ valor: 125, valorPago: 131.1, status: 'paga' })
    expect(multaEJuros(paga)).toBe(6.1)
  })
  it('multa e juros = valor pago − valor da fatura', () => {
    expect(multaEJuros(conta({ valor: 188.4, valorPago: 191.6 }))).toBe(3.2)
    expect(multaEJuros(conta({}))).toBe(0)
  })
})
