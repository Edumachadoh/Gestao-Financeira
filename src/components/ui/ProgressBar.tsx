import { cx } from '../../lib/cx'

interface ProgressBarProps {
  /** Nome lido pelo leitor de tela, ex.: "Pago do mês". */
  label: string
  value: number
  max: number
  /** Texto lido no lugar da porcentagem crua, ex.: "R$ 1.158,70 de R$ 1.842,30". */
  valueText?: string
  /** 'claro' para usar sobre o cartão escuro. */
  tone?: 'padrao' | 'claro'
  className?: string
}

/**
 * div com role="progressbar" em vez do <progress> nativo: o <progress> tem estilo
 * diferente em cada navegador e exige pseudo-elementos com prefixo para mudar a cor.
 */
export function ProgressBar({ label, value, max, valueText, tone = 'padrao', className }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      className={cx('h-2.5 w-full overflow-hidden rounded-full', tone === 'padrao' ? 'bg-borda' : 'bg-white/25', className)}
    >
      <div
        className={cx('h-full rounded-full transition-[width]', tone === 'padrao' ? 'bg-primaria' : 'bg-white')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
