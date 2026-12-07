import { cx } from '../../lib/cx'
import { formatarCentavos } from '../../lib/formatacao'
import { digitosParaCentavos } from '../../lib/moeda'
import { Field, type FieldProps } from './Field'

interface MoneyInputProps extends FieldProps {
  /** Valor em centavos inteiros (null = vazio). Centavos evitam erros de ponto flutuante. */
  centavos: number | null
  onChange: (centavos: number | null) => void
  /** 'destaque' = número grande, usado quando o valor é o campo principal da tela. */
  size?: 'normal' | 'destaque'
  /** Foca ao aparecer (ex.: campo que surge depois de uma escolha). */
  autoFocus?: boolean
}

/**
 * Campo de dinheiro com máscara de centavos (ver digitosParaCentavos para o trade-off).
 * - inputMode="numeric" abre o teclado só de números no celular.
 * - type="text" (não "number"): o type="number" não aceita "1.842,30" e, no desktop,
 *   muda o valor se a pessoa rolar o mouse em cima do campo.
 */
export function MoneyInput({ centavos, onChange, size = 'normal', autoFocus, ...field }: MoneyInputProps) {
  const destaque = size === 'destaque'
  return (
    <Field {...field}>
      {({ id, describedBy, invalid }) => (
        <div
          className={cx(
            'flex items-baseline gap-2 rounded-xl border bg-superficie px-4',
            // O anel de foco fica na moldura inteira, já que o <input> não tem borda própria.
            'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primaria',
            invalid ? 'border-atraso' : 'border-borda-campo',
            destaque ? 'py-3' : 'min-h-12 py-2',
          )}
        >
          <span aria-hidden="true" className={cx('valor font-semibold text-texto-sec', destaque ? 'text-2xl' : 'text-base')}>
            R$
          </span>
          <input
            id={id}
            autoFocus={autoFocus}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0,00"
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            value={centavos === null ? '' : formatarCentavos(centavos)}
            onChange={(e) => {
              const novo = digitosParaCentavos(e.target.value)
              // Apagar até "0,00" volta a ficar vazio; senão o campo travaria em zero.
              onChange(novo === 0 ? null : novo)
            }}
            className={cx(
              'valor w-full min-w-0 bg-transparent font-bold text-texto outline-none placeholder:font-semibold placeholder:text-texto-sec',
              destaque ? 'text-4xl' : 'text-base',
            )}
          />
        </div>
      )}
    </Field>
  )
}
