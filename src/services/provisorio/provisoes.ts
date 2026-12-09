import type { Provisao } from '../../types'

/**
 * Provisões de exemplo. Com hoje = 02/12/2026, dão R$ 150 + R$ 80 + R$ 56 = R$ 286,00 por mês,
 * o total da especificação (conferido em lib/provisao.test.ts).
 */
export const PROVISOES_INICIAIS: Provisao[] = [
  { id: 'prov-material', nome: 'Material escolar', valorTotal: 600, vencimento: '2027-01-31', valorGuardado: 300 },
  { id: 'prov-iptu', nome: 'IPTU', valorTotal: 480, vencimento: '2027-02-10', valorGuardado: 240 },
  { id: 'prov-ipva', nome: 'IPVA', valorTotal: 840, vencimento: '2027-03-15', valorGuardado: 616 },
]
