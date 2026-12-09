import { useId } from 'react'
import { cx } from '../../lib/cx'

interface SegmentedControlProps<T extends string> {
  legend: string
  /** Esconde a legenda visualmente (continua para o leitor de tela). */
  hideLegend?: boolean
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/**
 * Escolha entre poucas opções curtas lado a lado (ex.: 6 / 12 / 24 meses).
 * Mesma ideia do ChipGroup: rádios nativos escondidos, então as setas do teclado e o
 * anúncio "1 de 3" vêm de graça. Cada segmento tem no mínimo 44 px de altura.
 */
export function SegmentedControl<T extends string>({
  legend,
  hideLegend,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className={cx('mb-2 text-sm font-medium', hideLegend && 'sr-only')}>{legend}</legend>
      <div className="flex rounded-xl border border-borda bg-superficie p-1">
        {options.map((opt) => {
          const selecionado = opt.value === value
          return (
            <label
              key={opt.value}
              className={cx(
                'flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primaria',
                selecionado ? 'bg-primaria text-white' : 'text-texto-sec hover:text-texto',
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={selecionado}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
