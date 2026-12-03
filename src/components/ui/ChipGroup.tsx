import { useId, type ReactNode } from 'react'
import { cx } from '../../lib/cx'

export interface ChipOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
}

interface ChipGroupProps<T extends string> {
  legend: string
  options: ChipOption<T>[]
  value: T | undefined
  onChange: (value: T) => void
  /** Número de colunas na grade (a tela Nova conta usa 4). */
  columns?: 2 | 3 | 4
}

const COLUNAS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' } as const

/**
 * Escolha única entre opções visuais (tipo de conta). Por baixo, são <input type="radio">
 * nativos escondidos com sr-only. Trade-off: um <button aria-pressed> seria mais simples
 * de estilizar, mas o rádio nativo já traz de graça as setas do teclado, o agrupamento
 * pelo <fieldset> e o anúncio "1 de 10" no leitor de tela.
 */
export function ChipGroup<T extends string>({ legend, options, value, onChange, columns = 4 }: ChipGroupProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-texto">{legend}</legend>
      <div className={cx('grid gap-2', COLUNAS[columns])}>
        {options.map((opt) => {
          const selecionado = opt.value === value
          return (
            <label
              key={opt.value}
              className={cx(
                'flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2',
                'text-center text-xs font-medium transition-colors',
                // O anel de foco vai no <label>, já que o rádio real está invisível.
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primaria',
                selecionado
                  ? 'border-primaria bg-primaria-suave text-primaria'
                  : 'border-borda bg-superficie text-texto hover:border-borda-campo',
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
              {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
              {opt.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
