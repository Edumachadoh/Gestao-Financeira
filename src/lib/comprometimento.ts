/**
 * Quanto da renda vai para as contas: total do mês ÷ renda (regra da especificação).
 * Só existe se a renda foi informada (é opcional): devolve null caso contrário.
 * Resultado como fração (0,439 = 43,9%); a formatação em % fica na tela.
 */
export function percentualComprometido(totalDoMes: number, renda: number | undefined): number | null {
  if (!renda || renda <= 0) return null
  return totalDoMes / renda
}
