import { useId } from 'react'
import { Minus, Plus } from 'lucide-react'

interface StepperProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  /** Texto lido junto com o número, ex.: "pessoas". */
  unidade?: string
}

/**
 * Botões − / + com o número no meio. Escolhido no lugar de <input type="number"> porque
 * no celular as setinhas nativas são minúsculas e o teclado numérico é desnecessário
 * para valores pequenos (1 a 10 pessoas).
 */
export function Stepper({ label, value, onChange, min = 0, max = 99, unidade }: StepperProps) {
  const labelId = useId()
  const botao =
    'inline-flex size-12 items-center justify-center rounded-xl border border-borda-campo bg-superficie text-primaria ' +
    'transition-colors hover:bg-primaria-suave disabled:cursor-not-allowed disabled:text-texto-sec disabled:opacity-50'

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium text-texto">
        {label}
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={botao}
          aria-label={`Diminuir ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Minus aria-hidden="true" className="size-5" />
        </button>
        {/* aria-live: o leitor de tela anuncia o novo valor a cada toque. */}
        <output aria-live="polite" className="valor min-w-16 text-center text-2xl font-semibold">
          {value}
          {unidade && <span className="sr-only"> {unidade}</span>}
        </output>
        <button
          type="button"
          className={botao}
          aria-label={`Aumentar ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          <Plus aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  )
}
