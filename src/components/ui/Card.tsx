import type { HTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** 'escuro' é o cartão de destaque do painel (total do mês). */
  variant?: 'padrao' | 'escuro'
  /** Use 'section' quando o cartão tiver título próprio, para aparecer na navegação por regiões. */
  as?: 'div' | 'section' | 'article' | 'li'
}

export function Card({ variant = 'padrao', as: Tag = 'div', className, ...rest }: CardProps) {
  return (
    <Tag
      className={cx(
        'rounded-card p-4',
        // Cartão escuro em verde-petróleo: texto branco sobre #0F6B5E = 6,4:1.
        variant === 'padrao' ? 'border border-borda bg-superficie' : 'bg-primaria text-white',
        className,
      )}
      {...rest}
    />
  )
}
