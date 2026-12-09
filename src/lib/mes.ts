import type { DataISO, MesISO } from '../types'

const NOMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

/** '2026-12-10' → '2026-12' */
export function mesDaData(data: DataISO): MesISO {
  return data.slice(0, 7)
}

/** Avança ou volta n meses: somarMeses('2026-01', -1) → '2025-12'. */
export function somarMeses(mes: MesISO, n: number): MesISO {
  const [ano, m] = mes.split('-').map(Number) as [number, number]
  // Conta em "meses desde o ano zero": evita tratar a virada de ano como caso especial.
  const total = ano * 12 + (m - 1) + n
  const novoAno = Math.floor(total / 12)
  const novoMes = (total % 12) + 1
  return `${novoAno}-${String(novoMes).padStart(2, '0')}`
}

/** Quantos meses de `de` até `ate`: mesesEntre('2026-12', '2027-03') → 3. */
export function mesesEntre(de: MesISO, ate: MesISO): number {
  const indice = (mes: MesISO) => {
    const [ano, m] = mes.split('-').map(Number) as [number, number]
    return ano * 12 + (m - 1)
  }
  return indice(ate) - indice(de)
}

/** '2026-12' → 'Dezembro de 2026' */
export function nomeDoMes(mes: MesISO): string {
  const [ano, m] = mes.split('-').map(Number) as [number, number]
  return `${NOMES[m - 1]} de ${ano}`
}

/** '2026-12' → 'dez'; com ano: 'dez/26'. Para eixos de gráfico, onde o espaço é curto. */
export function nomeCurtoDoMes(mes: MesISO, comAno = false): string {
  const [ano, m] = mes.split('-') as [string, string]
  const curto = NOMES[Number(m) - 1]!.slice(0, 3).toLowerCase()
  return comAno ? `${curto}/${ano.slice(2)}` : curto
}

/** Valida texto vindo de fora (ex.: ?mes= na URL) antes de usar. */
export function ehMesValido(texto: string | null): texto is MesISO {
  return texto !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(texto)
}
