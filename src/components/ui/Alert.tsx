import type { ReactNode } from 'react'
import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import { cx } from '../../lib/cx'

type AlertTone = 'atraso' | 'alerta' | 'info'

const TONS: Record<AlertTone, { classes: string; Icone: typeof Info }> = {
  atraso: { classes: 'bg-atraso-fundo text-atraso', Icone: CircleAlert },
  alerta: { classes: 'bg-alerta-fundo text-alerta', Icone: TriangleAlert },
  info: { classes: 'bg-primaria-suave text-primaria', Icone: Info },
}

interface AlertProps {
  tone?: AlertTone
  title: string
  children?: ReactNode
  /** Link ou botão de ação (ex.: "Ver detalhe"). */
  action?: ReactNode
}

/**
 * Aviso destacado no conteúdo da página.
 * Sem role="alert" de propósito: esse papel faz o leitor de tela interromper o que estiver
 * lendo, o que só se justifica para algo que aparece de repente (erro ao salvar).
 * Um aviso que já vem com a página é lido na ordem normal.
 */
export function Alert({ tone = 'info', title, children, action }: AlertProps) {
  const { classes, Icone } = TONS[tone]
  return (
    <div className={cx('flex gap-3 rounded-card p-4', classes)}>
      <Icone aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold">{title}</p>
        {children && <div className="text-sm text-texto">{children}</div>}
        {action && <div className="mt-1">{action}</div>}
      </div>
    </div>
  )
}
