import { useId, type ReactNode } from 'react'

/**
 * Moldura comum a Input e Select: rótulo, dica e erro ligados ao campo.
 * - <label htmlFor>: tocar no rótulo foca o campo e o leitor de tela anuncia o nome.
 * - aria-describedby: a dica e o erro são lidos junto com o campo.
 * O rótulo fica sempre visível, acima do campo. Placeholder não serve de rótulo,
 * porque some quando a pessoa começa a digitar.
 */
export interface FieldProps {
  label: string
  hint?: string
  error?: string
  /** Esconde o rótulo visualmente, mas o mantém para leitores de tela. Use com moderação. */
  hideLabel?: boolean
}

interface FieldRenderArgs {
  id: string
  describedBy: string | undefined
  invalid: boolean
}

export function Field({
  label,
  hint,
  error,
  hideLabel,
  children,
}: FieldProps & { children: (args: FieldRenderArgs) => ReactNode }) {
  const id = useId()
  const hintId = hint ? `${id}-dica` : undefined
  const errorId = error ? `${id}-erro` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium text-texto'}>
        {label}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && (
        <p id={hintId} className="text-sm text-texto-sec">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-atraso">
          {error}
        </p>
      )}
    </div>
  )
}

/** Classes compartilhadas por input e select. 16 px de fonte evita o zoom automático do iOS ao focar. */
export const campoClasses =
  'min-h-12 w-full rounded-xl border border-borda-campo bg-superficie px-3.5 text-base text-texto ' +
  'placeholder:text-texto-sec aria-invalid:border-atraso'
