import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /**
   * Obrigatório: é o que o leitor de tela anuncia, já que o botão não tem texto visível.
   * Ser uma prop obrigatória faz o TypeScript impedir um botão de ícone sem nome.
   */
  label: string
  icon: ReactNode
  tone?: 'padrao' | 'claro'
}

export function IconButton({ label, icon, tone = 'padrao', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      // title mostra a dica ao passar o mouse no notebook.
      title={label}
      className={cx(
        // size-11 = 44 px: alvo de toque mínimo, mesmo com ícone de 20-24 px.
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors',
        tone === 'padrao' ? 'text-texto hover:bg-borda active:bg-borda' : 'text-white hover:bg-white/15',
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  )
}
