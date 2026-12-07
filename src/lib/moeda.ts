/**
 * Limite do campo de valor: R$ 9.999.999,99 (9 dígitos). Bem acima de qualquer conta da casa,
 * e evita números que perdem precisão ou quebram o layout.
 */
export const MAX_DIGITOS_VALOR = 9

/**
 * Converte o que a pessoa digitou em centavos, usando só os dígitos:
 * "248,70" → 24870 · "2487" → 2487 (R$ 24,87) · "" → null.
 *
 * É a "máscara de centavos" dos apps de banco brasileiros: cada dígito novo entra pela
 * direita (2 → 0,02 → 0,24 → 2,48 → 24,87). Trade-off: é rápido no teclado numérico e
 * dispensa vírgula (que alguns teclados Android nem mostram no modo numérico), mas para
 * digitar R$ 950 a pessoa precisa teclar "95000". A alternativa, digitar livre com vírgula,
 * é mais intuitiva para valores redondos, mas gera ambiguidade ("1.500" é mil e quinhentos
 * ou um e meio?) e exige validação mais complexa.
 */
export function digitosParaCentavos(texto: string): number | null {
  const digitos = texto.replace(/\D/g, '').slice(0, MAX_DIGITOS_VALOR)
  if (digitos === '') return null
  return Number.parseInt(digitos, 10)
}

/**
 * Soma valores em reais sem erro de ponto flutuante: soma em centavos inteiros e converte
 * no fim. Somando direto, 0.1 + 0.2 dá 0.30000000000000004 e os totais "quebram".
 */
export function somarReais(valores: number[]): number {
  return valores.reduce((total, v) => total + Math.round(v * 100), 0) / 100
}

/** Diferença a − b em reais, pelo mesmo motivo de somarReais. */
export function subtrairReais(a: number, b: number): number {
  return (Math.round(a * 100) - Math.round(b * 100)) / 100
}

/** Centavos inteiros → reais (24870 → 248.7). A divisão por 100 é exata para inteiros até 2^53. */
export function centavosParaReais(centavos: number): number {
  return centavos / 100
}

/**
 * Lê um número digitado no padrão brasileiro: "260" → 260 · "12,5" → 12.5 · "1.250,5" → 1250.5.
 * Devolve null se não for um número válido.
 */
export function lerNumeroBR(texto: string): number | null {
  const limpo = texto.trim().replace(/\./g, '').replace(',', '.')
  if (limpo === '' || !/^\d+(\.\d+)?$/.test(limpo)) return null
  return Number(limpo)
}
