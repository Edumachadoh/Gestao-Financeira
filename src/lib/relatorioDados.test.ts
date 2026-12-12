import { describe, expect, it } from 'vitest'
import type { Conta } from '../types'
import { montarRelatorio, nomeDoArquivo, type MeusDados } from './relatorioDados'

const conta = (p: Partial<Conta>): Conta => ({
  id: 'c',
  tipo: 'luz',
  competencia: '2026-11',
  valor: 188.4,
  vencimento: '2026-11-10',
  responsavelId: 'm1',
  status: 'pendente',
  recorrente: true,
  ...p,
})

const dados: MeusDados = {
  geradoEm: '2026-12-02',
  pessoa: { id: 'm1', nome: 'Ana', papel: 'administrador', email: 'ana@exemplo.com' },
  casa: { nome: 'Casa da Ana', pessoasUsandoOApp: 2 },
  avisos: { antesDoVencimento: true, foraDoPadrao: false },
  contas: [
    conta({ id: 'a', dataPagamento: '2026-11-09', valorPago: 188.4, status: 'paga' }),
    conta({ id: 'b', tipo: 'agua', competencia: '2026-12', vencimento: '2026-12-01', valor: 82 }),
  ],
  categorias: [],
}

describe('montarRelatorio', () => {
  const r = montarRelatorio(dados)
  it('contas da mais recente para a mais antiga, em português e com datas dd/mm/aaaa', () => {
    expect(r.contas.map((c) => c.conta)).toEqual(['Água', 'Luz'])
    expect(r.contas[0]).toMatchObject({ mes: 'Dezembro de 2026', vencimento: '01/12/2026', situacao: 'Atrasada' })
    expect(r.contas[1]).toMatchObject({ situacao: 'Paga', pagoEm: '09/11/2026', valorPago: 188.4 })
  })
  it('dados pessoais legíveis, sem ids internos', () => {
    expect(r.pessoais).toContainEqual(['Aviso de conta fora do padrão', 'Desligado'])
    expect(JSON.stringify(r)).not.toContain('"m1"')
  })
  it('nome do arquivo leva a data', () => {
    expect(nomeDoArquivo('2026-12-02', 'pdf')).toBe('meus-dados-contas-da-casa-2026-12-02.pdf')
  })
})
