import type { InputHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'
import { campoClasses, Field, type FieldProps } from './Field'

type InputProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>

export function Input({ label, hint, error, hideLabel, className, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cx(campoClasses, className)}
          {...rest}
        />
      )}
    </Field>
  )
}
