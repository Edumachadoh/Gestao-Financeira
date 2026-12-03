import { cx } from '../../lib/cx'

export type ButtonVariant = 'primario' | 'secundario' | 'perigo' | 'texto'

/**
 * As classes ficam separadas do componente para poder estilizar um <Link> do React Router
 * como botão sem criar um <button> dentro de <a> (HTML inválido). A regra é: se navega,
 * é link; se executa uma ação, é botão. A aparência pode ser a mesma.
 */
export function buttonClasses(
  variant: ButtonVariant = 'primario',
  { fullWidth = false, className }: { fullWidth?: boolean; className?: string } = {},
): string {
  return cx(
    // min-h-12 = 48 px: acima dos 44 px mínimos de alvo de toque.
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold',
    'transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50',
    {
      primario: 'bg-primaria text-white hover:bg-primaria-escura active:bg-primaria-escura',
      secundario:
        'border border-primaria bg-superficie text-primaria hover:bg-primaria-suave active:bg-primaria-suave',
      perigo: 'border border-atraso bg-superficie text-atraso hover:bg-atraso-fundo active:bg-atraso-fundo',
      texto: 'px-3 text-primaria underline-offset-4 hover:underline',
    }[variant],
    fullWidth && 'w-full',
    className,
  )
}
