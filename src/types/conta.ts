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
  | 'alimentacao'
  | 'roupas'
  | 'farmacia'
  | 'financiamento'
  | 'parcela'
  | 'outros'

/**
 * Categoria de uma conta: um tipo padrão (acima) ou uma categoria criada pela família.
 *
 * Trade-off: os tipos padrão continuam como união fixa (os cálculos de luz/água/gás
 * dependem deles) e as categorias da família ficam numa tabela à parte, ligada por
 * `categoriaId`. A alternativa seria uma tabela única de categorias, com as padrão
 * marcadas como "do sistema". Ela é mais uniforme no banco, mas obrigaria todo cálculo a
 * procurar "qual id é a luz?". Para o back-end vale reavaliar: a tabela única também funciona.
 */
export type TipoDaConta = TipoConta | 'personalizada'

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

/** Mês no formato 'AAAA-MM' (ex.: '2026-12'). Também é string, pelo mesmo motivo da DataISO. */
export type MesISO = string

export interface Conta {
  id: string
  tipo: TipoDaConta
  /**
   * Mês a que a conta pertence (o "mês de referência" impresso nas faturas). É ele que
   * decide em qual mês a conta aparece e soma, não o vencimento. Exemplo da especificação:
   * o gás de dezembro venceu em 28/11 e entra no total de dezembro.
   * (Campo acrescentado à especificação.)
   */
  competencia: MesISO
  /** Só quando tipo === 'personalizada': qual categoria da família. */
  categoriaId?: string
  /** Só quando tipo === 'outros': o que é a conta (ex.: "Faxina"). */
  descricao?: string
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

/**
 * O que a tela envia ao cadastrar. id e status são decididos por quem salva (hoje o mock,
 * amanhã a API); pagamento só existe depois.
 */
export type NovaConta = Omit<Conta, 'id' | 'status' | 'dataPagamento' | 'valorPago'>
