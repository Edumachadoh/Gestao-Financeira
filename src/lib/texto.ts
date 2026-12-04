/**
 * Forma "canônica" de um texto para comparar: sem acento, minúsculo, espaços simples.
 * "  Farmácia " e "farmacia" viram a mesma coisa. Usada para achar duplicatas e filtrar sugestões.
 */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD') // separa "á" em "a" + acento...
    .replace(/\p{Diacritic}/gu, '') // ...e remove o acento
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

/** Tira espaços das pontas e espaços repetidos, mantendo maiúsculas e acentos. */
export function limparEspacos(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ')
}
