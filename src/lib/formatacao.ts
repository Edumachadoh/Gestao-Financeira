/*
 * Formatação para exibição. Os Intl.NumberFormat são criados uma vez só (no módulo),
 * porque criar um formatador a cada chamada é caro e eles são usados em listas.
 */

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const decimal2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 1842.3 → "R$ 1.842,30" */
export function formatarMoeda(valor: number): string {
  // O Intl usa um espaço inseparável (U+00A0) depois do "R$". Ele é mantido: impede que
  // o "R$" fique numa linha e o número na outra.
  return moeda.format(valor)
}

/** 24870 → "248,70" (sem o "R$"; usado dentro do campo de valor). */
export function formatarCentavos(centavos: number): string {
  return decimal2.format(centavos / 100)
}

/** '2026-12-10' → '10/12/2026'. Só manipula texto: não passa por Date, então não sofre com fuso. */
export function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

/** '2026-12-10' → '10/12'. Para listas do mês, onde o ano é óbvio. */
export function formatarDataCurta(iso: string): string {
  const [, mes, dia] = iso.split('-')
  return `${dia}/${mes}`
}
