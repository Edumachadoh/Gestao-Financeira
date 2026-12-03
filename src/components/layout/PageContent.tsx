import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

/**
 * Área de conteúdo de cada tela: <main> com o id do SkipLink, largura máxima e margens.
 * max-w-xl (576 px): no notebook o conteúdo fica numa coluna legível no centro, em vez de
 * esticar cartões e listas pela tela inteira.
 */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main id="conteudo" tabIndex={-1} className={cx('mx-auto flex max-w-xl flex-col gap-4 px-safe pt-2 outline-none', className)}>
      {children}
    </main>
  )
}
