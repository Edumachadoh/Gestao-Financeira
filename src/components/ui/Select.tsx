import type { SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '../../lib/cx'
import { campoClasses, Field, type FieldProps } from './Field'

interface Opcao {
  value: string
  label: string
}

type SelectProps = FieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
    options: Opcao[]
  }

/**
 * <select> nativo de propósito: no celular ele abre o seletor do sistema (roda no iOS,
 * lista no Android), que é acessível e familiar. Um dropdown customizado seria mais bonito,
 * mas daria muito trabalho para ficar tão acessível quanto.
 */
export function Select({ label, hint, error, hideLabel, options, className, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <select
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={cx(campoClasses, 'appearance-none pr-10', className)}
            {...rest}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-texto-sec"
          />
        </div>
      )}
    </Field>
  )
}
