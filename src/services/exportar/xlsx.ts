import writeXlsxFile, { type Row } from 'write-excel-file/browser'
import type { Relatorio } from '../../lib/relatorioDados'

const FORMATO_REAL = '"R$" #,##0.00'

const cabecalho = (textos: string[]): Row =>
  textos.map((value) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#E3F2EF' }))

/**
 * Planilha (.xlsx) para quem quer somar, filtrar ou levar os dados para outro lugar
 * (portabilidade, LGPD art. 18). Abre no Excel, no Google Planilhas e no LibreOffice.
 * Valores vão como número com formato de Real, não como texto: assim dá para somar.
 * Datas vão como texto dd/mm/aaaa: um Date do JavaScript poderia mudar de dia por causa do fuso.
 * Carregado só ao tocar no botão (import dinâmico na tela).
 */
export async function gerarXlsx(r: Relatorio): Promise<Blob> {
  const dados: Row[] = [
    cabecalho(['Dado', 'Valor']),
    ...r.pessoais.map(([rotulo, valor]): Row => [rotulo, valor]),
    ['Gerado em', r.geradoEm],
  ]

  const contas: Row[] = [
    cabecalho(['Mês', 'Conta', 'Vencimento', 'Valor', 'Situação', 'Pago em', 'Valor pago']),
    ...r.contas.map(
      (c): Row => [
        c.mes,
        c.conta,
        c.vencimento,
        { value: c.valor, type: Number, format: FORMATO_REAL },
        c.situacao,
        c.pagoEm || null,
        c.valorPago === null ? null : { value: c.valorPago, type: Number, format: FORMATO_REAL },
      ],
    ),
  ]

  return writeXlsxFile([
    { sheet: 'Meus dados', data: dados, columns: [{ width: 34 }, { width: 36 }] },
    {
      sheet: 'Contas',
      data: contas,
      // Cabeçalho congelado: ao rolar uma lista longa, os nomes das colunas continuam visíveis.
      stickyRowsCount: 1,
      columns: [{ width: 20 }, { width: 22 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }],
    },
  ]).toBlob()
}
