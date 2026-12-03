export type TipoConta =
  | 'luz'
  | 'agua'
  | 'gas'
  | 'internet'
  | 'aluguel'
  | 'condominio'
  | 'celular'
  | 'streaming'
  | 'iptu'
  | 'outros'

/**
 * - pendente: ainda não venceu e não foi paga
 * - paga: tem dataPagamento
 * - atrasada: venceu e não foi paga (calculado a partir de vencimento × hoje, ponto 14)
 * - a_confirmar: gerada automaticamente pela recorrência; espera a pessoa conferir o valor
 */
export type StatusConta = 'pendente' | 'paga' | 'atrasada' | 'a_confirmar'

export type UnidadeConsumo = 'kWh' | 'm³'

/**
 * Datas são strings ISO 'AAAA-MM-DD', nunca Date. `new Date('2026-12-10')` é lido
 * como meia-noite UTC e no Brasil vira 09/12 às 21h (ponto 11).
 */
export type DataISO = string

export interface Conta {
  id: string
  tipo: TipoConta
  /** Valor da fatura, em reais. */
  valor: number
  vencimento: DataISO
  dataPagamento?: DataISO
  /**
   * Quanto foi de fato pago. Quando é maior que `valor`, a diferença é multa e juros
   * (campo acrescentado à especificação, ponto 3).
   */
  valorPago?: number
  responsavelId: string
  status: StatusConta
  recorrente: boolean
  /** Só para luz (kWh), água e gás (m³). */
  consumo?: number
  unidade?: UnidadeConsumo
}
