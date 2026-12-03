import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { buttonClasses, type ButtonVariant } from './buttonStyles'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  fullWidth?: boolean
  /** Ícone à esquerda do texto (decorativo; o texto já descreve a ação). */
  icon?: ReactNode
}

export function Button({
  variant = 'primario',
  fullWidth,
  icon,
  className,
  // type="button" como padrão: o padrão do HTML é "submit", e um botão comum dentro
  // de um <form> enviaria o formulário sem querer.
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses(variant, { fullWidth, className })} {...rest}>
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </button>
  )
}
