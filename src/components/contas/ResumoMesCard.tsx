import { formatarMoeda } from '../../lib/formatacao'
import { Card } from '../ui/Card'
import { ProgressBar } from '../ui/ProgressBar'

interface ResumoMesCardProps {
  /** Ex.: "dezembro". */
  nomeMes: string
  totalPrevisto: number
  totalPago: number
  falta: number
}

/** Cartão escuro do Início: quanto o mês vai custar, quanto já foi pago e quanto falta. */
export function ResumoMesCard({ nomeMes, totalPrevisto, totalPago, falta }: ResumoMesCardProps) {
  const pct = totalPrevisto > 0 ? Math.round((totalPago / totalPrevisto) * 100) : 0
  return (
    <Card as="section" variant="escuro" aria-labelledby="resumo-titulo" className="flex flex-col gap-3 p-5">
      <div>
        {/* text-white/85 sobre #0F6B5E ainda passa de 4,5:1; o branco puro fica para os números. */}
        <h2 id="resumo-titulo" className="font-sans text-sm font-medium text-white/85">
          Total previsto em {nomeMes}
        </h2>
        <p className="valor text-4xl font-bold">{formatarMoeda(totalPrevisto)}</p>
      </div>
      <ProgressBar
        tone="claro"
        label="Quanto já foi pago"
        value={totalPago}
        max={totalPrevisto}
        valueText={`${pct}% pago: ${formatarMoeda(totalPago)} de ${formatarMoeda(totalPrevisto)}`}
      />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-sm text-white/85">Pago · {pct}%</p>
          <p className="valor text-lg font-semibold">{formatarMoeda(totalPago)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-white/85">Falta pagar</p>
          <p className="valor text-lg font-semibold">{formatarMoeda(falta)}</p>
        </div>
      </div>
    </Card>
  )
}
