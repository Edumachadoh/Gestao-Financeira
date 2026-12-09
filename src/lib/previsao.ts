/** Quantos meses entram na média móvel da previsão (regra da especificação). */
export const MESES_PREVISAO = 3

/**
 * Previsão do próximo mês: média simples dos últimos 3 totais mensais.
 * Trade-off: é ingênua de propósito. Não enxerga sazonalidade (o gás sobe no inverno) nem
 * reajustes anuais, mas é fácil de explicar à família ("a média dos últimos 3 meses") e não
 * exige anos de histórico. Uma média do mesmo mês em anos anteriores capturaria a
 * sazonalidade quando houver dados suficientes.
 * Devolve null se ainda não há 3 meses.
 */
export function preverProximoMes(totais: number[]): number | null {
  if (totais.length < MESES_PREVISAO) return null
  const ultimos = totais.slice(-MESES_PREVISAO)
  // Soma em centavos para não acumular erro de ponto flutuante; arredonda o resultado ao centavo.
  const somaCentavos = ultimos.reduce((s, v) => s + Math.round(v * 100), 0)
  return Math.round(somaCentavos / MESES_PREVISAO) / 100
}
