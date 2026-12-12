import { describe, expect, it } from 'vitest'
import { gerarHistorico, HOJE } from '../provisorio/historico'
import { montarRelatorio } from '../../lib/relatorioDados'
import { gerarPdf } from './pdf'
import { gerarXlsx } from './xlsx'

// Relatório com o histórico inteiro de uma pessoa (~140 contas): força várias páginas no PDF.
const relatorio = montarRelatorio({
  geradoEm: HOJE,
  pessoa: { id: 'm1', nome: 'Ana', papel: 'administrador', email: 'ana@exemplo.com' },
  casa: { nome: 'Casa da Ana', pessoasUsandoOApp: 2 },
  avisos: { antesDoVencimento: true, foraDoPadrao: true },
  contas: gerarHistorico(),
  categorias: [],
})

const inicio = async (blob: Blob, n: number) => new Uint8Array(await blob.arrayBuffer()).slice(0, n)

describe('arquivos de "Baixar meus dados"', () => {
  it('PDF válido (começa com %PDF)', async () => {
    const pdf = gerarPdf(relatorio)
    expect(new TextDecoder().decode(await inicio(pdf, 4))).toBe('%PDF')
    expect(pdf.size).toBeGreaterThan(5000)
  })
  it('planilha válida (.xlsx é um zip: começa com PK)', async () => {
    const xlsx = await gerarXlsx(relatorio)
    expect(new TextDecoder().decode(await inicio(xlsx, 2))).toBe('PK')
  })
})
