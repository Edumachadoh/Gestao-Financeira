import { cx } from '../../lib/cx'

interface SwitchProps {
  label: string
  /** Explicação curta abaixo do rótulo. */
  descricao?: string
  checked: boolean
  onChange: (checked: boolean) => void
  /** Foca ao aparecer (ex.: primeiro controle de um painel que acabou de abrir). */
  autoFocus?: boolean
}

/**
 * Interruptor liga/desliga. <button role="switch" aria-checked> é o padrão da WAI-ARIA:
 * o leitor de tela anuncia "Repete todo mês, interruptor, ligado".
 * A linha inteira (texto + trilho) é o botão, o que dá um alvo de toque grande.
 */
export function Switch({ label, descricao, checked, onChange, autoFocus }: SwitchProps) {
  return (
    <button
      type="button"
      autoFocus={autoFocus}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-4 rounded-xl py-2 text-left"
    >
      <span className="flex flex-col">
        <span className="font-medium text-texto">{label}</span>
        {descricao && <span className="text-sm text-texto-sec">{descricao}</span>}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          'relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors',
          // Desligado: trilho #8A94A3 (3:1 sobre branco), para o controle ser visível.
          checked ? 'bg-primaria' : 'bg-borda-campo',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  )
}
