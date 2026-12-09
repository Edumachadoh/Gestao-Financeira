import { describe, expect, it } from 'vitest'
import { resumirMes } from '../../lib/contasDoMes'
import { somarReais } from '../../lib/moeda'
import { gerarHistorico, HOJE } from './historico'

/** Confere que os dados de exemplo batem com os números da especificação. */
describe('histórico provisório', () => {
  const contas = gerarHistorico()

  it('tem os totais mensais de 2026 da especificação', () => {
    const totais = Array.from({ length: 12 }, (_, i) => {
      const mes = `2026-${String(i + 1).padStart(2, '0')}`
      return somarReais(contas.filter((c) => c.competencia === mes).map((c) => c.valor))
    })
    expect(totais).toEqual([1712, 1690, 1655, 1688, 1702, 1795, 1868, 1854, 1760, 1731, 1749, 1842.3])
  })

  it('tem 2025 completo (24 meses no total), tudo pago, e mais barato que 2026', () => {
    const de2025 = contas.filter((c) => c.competencia.startsWith('2025'))
    expect(new Set(de2025.map((c) => c.competencia)).size).toBe(12)
    expect(de2025.every((c) => c.dataPagamento)).toBe(true)
    const total = (ano: string) =>
      somarReais(contas.filter((c) => c.competencia.startsWith(ano)).map((c) => c.valor))
    expect(total('2025')).toBeLessThan(total('2026'))
  })

  it('tem a luz de novembro com 214 kWh e R$ 188,40', () => {
    const luz = contas.find((c) => c.id === '2026-11-luz')!
    expect([luz.consumo, luz.valor]).toEqual([214, 188.4])
  })

  it('monta dezembro como na especificação', () => {
    const r = resumirMes(contas, '2026-12', HOJE)
    expect(r.totalPrevisto).toBe(1842.3)
    expect(r.totalPago).toBe(1158.7)
    expect(r.falta).toBe(683.6)
    expect(r.pagas.map((c) => c.tipo).sort()).toEqual(['agua', 'aluguel', 'celular', 'streaming'])
    expect(r.paraConfirmar.map((c) => c.tipo)).toEqual(['condominio', 'internet'])
    // Gás atrasado (venceu 28/11) vem antes da luz (vence 10/12).
    expect(r.pendentes.map((c) => [c.tipo, c.status, c.vencimento])).toEqual([
      ['gas', 'atrasada', '2026-11-28'],
      ['luz', 'pendente', '2026-12-10'],
    ])
  })
})
