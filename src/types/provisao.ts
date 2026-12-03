import type { DataISO } from './conta'

/** Gasto grande e previsível (IPTU, IPVA, material escolar) para ir guardando aos poucos. */
export interface Provisao {
  id: string
  nome: string
  valorTotal: number
  vencimento: DataISO
  valorGuardado: number
}
