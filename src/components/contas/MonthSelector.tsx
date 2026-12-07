import { ChevronLeft, ChevronRight } from 'lucide-react'
import { nomeDoMes, somarMeses } from '../../lib/mes'
import type { MesISO } from '../../types'
import { IconButton } from '../ui/IconButton'

interface MonthSelectorProps {
  mes: MesISO
  onChange: (mes: MesISO) => void
  /** Limites (inclusivos). As setas ficam desabilitadas neles. */
  min?: MesISO
  max?: MesISO
}

/**
 * Seletor de mês com setas. Trade-off: setas são rápidas para "mês passado / este mês",
 * que é o uso comum. Para pular vários meses, uma lista ou grade de meses seria melhor;
 * fica para quando o histórico for longo.
 */
export function MonthSelector({ mes, onChange, min, max }: MonthSelectorProps) {
  const anterior = somarMeses(mes, -1)
  const proximo = somarMeses(mes, 1)
  // Comparar 'AAAA-MM' como texto funciona como comparar datas (mesmo motivo das DataISO).
  const podeVoltar = !min || anterior >= min
  const podeAvancar = !max || proximo <= max

  return (
    <div className="flex items-center justify-between rounded-card border border-borda bg-superficie p-1">
      <IconButton
        label={`Mês anterior: ${nomeDoMes(anterior)}`}
        icon={<ChevronLeft className="size-6" />}
        disabled={!podeVoltar}
        onClick={() => onChange(anterior)}
        className="disabled:opacity-30"
      />
      {/* aria-live: ao trocar de mês, o leitor de tela anuncia o novo mês. */}
      <p aria-live="polite" className="font-display text-lg font-semibold">
        {nomeDoMes(mes)}
      </p>
      <IconButton
        label={`Próximo mês: ${nomeDoMes(proximo)}`}
        icon={<ChevronRight className="size-6" />}
        disabled={!podeAvancar}
        onClick={() => onChange(proximo)}
        className="disabled:opacity-30"
      />
    </div>
  )
}
