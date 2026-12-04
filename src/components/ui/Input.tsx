import type { ComponentProps } from 'react'
import { cx } from '../../lib/cx'
import { campoClasses, Field, type FieldProps } from './Field'

// ComponentProps<'input'> inclui `ref` (no React 19, ref é uma prop comum), o que permite
// a quem usa o Input focar o campo.
type InputProps = FieldProps &
  Omit<ComponentProps<'input'>, 'id'> & {
    /** Unidade exibida dentro do campo, à direita (ex.: "kWh"). */
    suffix?: string
  }

export function Input({ label, hint, error, hideLabel, suffix, className, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={cx(campoClasses, suffix && 'pr-16', className)}
            {...rest}
          />
          {suffix && (
            // aria-hidden: a unidade já faz parte do rótulo lido (ex.: "Consumo do mês (kWh)").
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-medium text-texto-sec"
            >
              {suffix}
            </span>
          )}
        </div>
      )}
    </Field>
  )
}
