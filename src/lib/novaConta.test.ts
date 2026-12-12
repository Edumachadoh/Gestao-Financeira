import { describe, expect, it } from 'vitest'
import type { CategoriaPersonalizada } from '../types'
import { dataPagamentoNoCadastro, statusInicial, validarNovaConta, type FormNovaConta } from './novaConta'

describe('dataPagamentoNoCadastro', () => {
  it('vencimento hoje ou no futuro: pagou hoje', () => {
    expect(dataPagamentoNoCadastro('2026-12-10', '2026-12-02')).toBe('2026-12-02')
    expect(dataPagamentoNoCadastro('2026-12-02', '2026-12-02')).toBe('2026-12-02')
  })
  it('vencimento no passado: pagou em dia (não inventa atraso)', () => {
    expect(dataPagamentoNoCadastro('2026-11-10', '2026-12-02')).toBe('2026-11-10')
  })
})

const valido: FormNovaConta = {
  categoria: 'luz',
  valorCentavos: 24870,
  vencimento: '2026-12-10',
  responsavelId: 'm1',
  recorrente: true,
  consumo: '260',
  descricao: '',
}

const academia: CategoriaPersonalizada = { id: 'cat-1', nome: 'Academia', recorrentePadrao: true }

describe('validarNovaConta', () => {
  it('monta a conta com valor em reais e consumo em kWh', () => {
    expect(validarNovaConta(valido, [])).toEqual({
      ok: true,
      dados: {
        tipo: 'luz',
        valor: 248.7,
        vencimento: '2026-12-10',
        competencia: '2026-12',
        responsavelId: 'm1',
        recorrente: true,
        consumo: 260,
        unidade: 'kWh',
      },
    })
  })

  it('usa m³ para água e aceita decimal com vírgula', () => {
    const r = validarNovaConta({ ...valido, categoria: 'agua', consumo: '12,5' }, [])
    expect(r.ok && r.dados.consumo).toBe(12.5)
    expect(r.ok && r.dados.unidade).toBe('m³')
  })

  it('aceita consumo vazio (é opcional)', () => {
    const r = validarNovaConta({ ...valido, consumo: '' }, [])
    expect(r.ok).toBe(true)
    expect(r.ok && 'consumo' in r.dados).toBe(false)
  })

  it('descarta consumo e descrição que não pertencem ao tipo escolhido', () => {
    const r = validarNovaConta({ ...valido, categoria: 'internet', consumo: '260', descricao: 'Faxina' }, [])
    expect(r.ok && Object.keys(r.dados)).not.toContain('consumo')
    expect(r.ok && Object.keys(r.dados)).not.toContain('unidade')
    expect(r.ok && Object.keys(r.dados)).not.toContain('descricao')
  })

  it('aceita os tipos novos (alimentação, parcela...)', () => {
    const r = validarNovaConta({ ...valido, categoria: 'parcela', consumo: '' }, [])
    expect(r.ok && r.dados.tipo).toBe('parcela')
  })

  it('exige descrição em "Outros" e salva sem espaços sobrando', () => {
    const vazio = validarNovaConta({ ...valido, categoria: 'outros', descricao: '   ' }, [])
    expect(!vazio.ok && vazio.erros.descricao).toMatch(/Faxina/)

    const ok = validarNovaConta({ ...valido, categoria: 'outros', descricao: '  Faxina  da semana ' }, [])
    expect(ok.ok && ok.dados.descricao).toBe('Faxina da semana')
  })

  it('salva categoria da família como "personalizada" com o id dela', () => {
    const r = validarNovaConta({ ...valido, categoria: 'cat-1', consumo: '' }, [academia])
    expect(r.ok && r.dados.tipo).toBe('personalizada')
    expect(r.ok && r.dados.categoriaId).toBe('cat-1')
  })

  it('recusa categoria que não existe ou que foi excluída (arquivada)', () => {
    const r = validarNovaConta({ ...valido, categoria: 'cat-sumiu' }, [academia])
    expect(!r.ok && r.erros.categoria).toBeTruthy()

    const arquivada = validarNovaConta({ ...valido, categoria: 'cat-1', consumo: '' }, [{ ...academia, arquivada: true }])
    expect(!arquivada.ok && arquivada.erros.categoria).toBeTruthy()
  })

  it('aponta todos os campos obrigatórios de uma vez', () => {
    const r = validarNovaConta(
      {
        categoria: undefined,
        valorCentavos: null,
        vencimento: '',
        responsavelId: '',
        recorrente: false,
        consumo: '',
        descricao: '',
      },
      [],
    )
    expect(!r.ok && Object.keys(r.erros).sort()).toEqual(['categoria', 'responsavelId', 'valor', 'vencimento'])
  })

  it('recusa valor zero e consumo que não é número', () => {
    const r = validarNovaConta({ ...valido, valorCentavos: 0, consumo: 'muito' }, [])
    expect(!r.ok && r.erros.valor).toBeTruthy()
    expect(!r.ok && r.erros.consumo).toMatch(/260/)
  })
})

describe('statusInicial', () => {
  it('atrasada se venceu antes de hoje; pendente se vence hoje ou depois', () => {
    expect(statusInicial('2026-11-28', '2026-12-02')).toBe('atrasada')
    expect(statusInicial('2026-12-02', '2026-12-02')).toBe('pendente')
    expect(statusInicial('2026-12-10', '2026-12-02')).toBe('pendente')
  })
})
