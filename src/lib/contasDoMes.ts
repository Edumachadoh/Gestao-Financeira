import type { Conta, DataISO, MesISO, StatusConta } from '../types'
import { somarReais, subtrairReais } from './moeda'

/**
 * Status real de uma conta hoje. "Atrasada" é calculada, não gravada (ponto 14): uma conta
 * gravada como "pendente" vira atrasada sozinha quando o vencimento passa, sem ninguém
 * precisar atualizar o banco.
 */
export function statusAtual(conta: Conta, hoje: DataISO): StatusConta {
  if (conta.status === 'paga' || conta.dataPagamento) return 'paga'
  if (conta.status === 'a_confirmar') return 'a_confirmar'
  return conta.vencimento < hoje ? 'atrasada' : 'pendente'
}

export interface ResumoMes {
  /** Recorrentes geradas pelo histórico, esperando a pessoa conferir o valor. */
  paraConfirmar: Conta[]
  /** Pendentes e atrasadas: atrasadas primeiro, depois por vencimento. */
  pendentes: Conta[]
  pagas: Conta[]
  /** Soma de tudo do mês, inclusive o que falta confirmar. */
  totalPrevisto: number
  totalPago: number
  falta: number
}

const porVencimento = (a: Conta, b: Conta) => a.vencimento.localeCompare(b.vencimento)

/**
 * Separa as contas de um mês nas três seções da tela e calcula os totais.
 * O total pago usa o valor da fatura (não o valorPago), para multas e juros não inflarem
 * o "pago". Eles aparecem à parte, nas Análises.
 */
export function resumirMes(contas: Conta[], mes: MesISO, hoje: DataISO): ResumoMes {
  const doMes = contas.filter((c) => c.competencia === mes).map((c) => ({ ...c, status: statusAtual(c, hoje) }))

  const paraConfirmar = doMes.filter((c) => c.status === 'a_confirmar').sort(porVencimento)
  const pendentes = doMes
    .filter((c) => c.status === 'pendente' || c.status === 'atrasada')
    // Atrasada primeiro: é o que mais precisa de atenção (e pode estar gerando juros).
    .sort((a, b) => Number(b.status === 'atrasada') - Number(a.status === 'atrasada') || porVencimento(a, b))
  const pagas = doMes.filter((c) => c.status === 'paga').sort(porVencimento)

  const totalPrevisto = somarReais(doMes.map((c) => c.valor))
  const totalPago = somarReais(pagas.map((c) => c.valor))

  return { paraConfirmar, pendentes, pagas, totalPrevisto, totalPago, falta: subtrairReais(totalPrevisto, totalPago) }
}

/** Confirma uma recorrente: grava o valor conferido e ela passa a ser uma conta comum a pagar. */
export function confirmarConta(conta: Conta, valor: number): Conta {
  return { ...conta, valor, status: 'pendente' }
}

/**
 * Marca como paga hoje. `valorPago` é quanto saiu do bolso: igual ao da fatura quando
 * pagou em dia; maior quando houve multa e juros (a tela pergunta isso só nas atrasadas).
 * O `valor` da fatura nunca muda, e a diferença é calculada por multaEJuros.
 */
export function pagarConta(conta: Conta, hoje: DataISO, valorPago: number = conta.valor): Conta {
  return { ...conta, status: 'paga', dataPagamento: hoje, valorPago }
}

/** Desfaz o pagamento (botão "Desfazer"): volta a ser uma conta a pagar. */
export function desfazerPagamento(conta: Conta): Conta {
  const { dataPagamento: _d, valorPago: _v, ...resto } = conta
  return { ...resto, status: 'pendente' }
}

/** Multa e juros pagos numa conta (0 se pagou em dia ou ainda não pagou). */
export function multaEJuros(conta: Conta): number {
  if (conta.valorPago === undefined) return 0
  return Math.max(0, subtrairReais(conta.valorPago, conta.valor))
}
