import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { formatarMoeda } from '../../lib/formatacao'
import type { Relatorio } from '../../lib/relatorioDados'

/** Verde-petróleo da marca em RGB (jsPDF não lê variáveis CSS). */
const PRIMARIA: [number, number, number] = [15, 107, 94]
const MARGEM = 14

/**
 * PDF para ler e imprimir: o formato que qualquer celular abre sem instalar nada.
 * Este módulo é carregado só quando a pessoa toca no botão (import dinâmico na tela):
 * a biblioteca de PDF é pesada e quase ninguém usa a função todo dia.
 * Fonte Helvetica (embutida no jsPDF): cobre os acentos do português.
 */
export function gerarPdf(r: Relatorio): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(20, 32, 51)
  doc.text(r.titulo, MARGEM, 20)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(91, 102, 117)
  doc.text(`Gerado em ${r.geradoEm}`, MARGEM, 27)

  autoTable(doc, {
    startY: 34,
    theme: 'plain',
    body: r.pessoais,
    styles: { fontSize: 10, cellPadding: 1.5 },
    columnStyles: { 0: { textColor: [91, 102, 117], cellWidth: 70 }, 1: { fontStyle: 'bold' } },
    margin: { left: MARGEM, right: MARGEM },
  })

  const depoisDosDados = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(20, 32, 51)
  doc.text('Contas no seu nome', MARGEM, depoisDosDados + 10)

  autoTable(doc, {
    startY: depoisDosDados + 14,
    head: [['Mês', 'Conta', 'Vencimento', 'Valor', 'Situação', 'Pago em', 'Valor pago']],
    body: r.contas.map((c) => [
      c.mes,
      c.conta,
      c.vencimento,
      formatarMoeda(c.valor),
      c.situacao,
      c.pagoEm || '-',
      c.valorPago === null ? '-' : formatarMoeda(c.valorPago),
    ]),
    styles: { fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: PRIMARIA, textColor: 255 },
    alternateRowStyles: { fillColor: [244, 246, 248] },
    columnStyles: { 3: { halign: 'right' }, 6: { halign: 'right' } },
    margin: { left: MARGEM, right: MARGEM },
    // Rodapé em toda página: tabela longa vira várias páginas, e cada uma diz de onde veio.
    didDrawPage: () => {
      doc.setFontSize(8).setTextColor(91, 102, 117)
      doc.text(`Contas da Casa · página ${doc.getNumberOfPages()}`, MARGEM, doc.internal.pageSize.getHeight() - 8)
    },
  })

  // Devolve o arquivo em vez de baixar: quem chama decide o que fazer (e dá para testar sem navegador).
  return doc.output('blob')
}
