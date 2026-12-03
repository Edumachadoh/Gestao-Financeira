import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import type { StatusConta } from '../../types'

export type BadgeTone = 'sucesso' | 'neutro' | 'atraso' | 'alerta'

const TONS: Record<BadgeTone, string> = {
  sucesso: 'bg-primaria-suave text-primaria',
  neutro: 'bg-neutro-fundo text-texto-sec',
  atraso: 'bg-atraso-fundo text-atraso',
  alerta: 'bg-alerta-fundo text-alerta',
}

interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
}

export function Badge({ tone = 'neutro', children }: BadgeProps) {
  return (
    <span
      className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap', TONS[tone])}
    >
      {children}
    </span>
  )
}

/**
 * O status sempre aparece em texto, não só em cor: quem não distingue vermelho de verde
 * (cerca de 8% dos homens) precisa ler "Atrasada".
 */
const STATUS: Record<StatusConta, { tone: BadgeTone; texto: string }> = {
  paga: { tone: 'sucesso', texto: 'Paga' },
  pendente: { tone: 'neutro', texto: 'Pendente' },
  atrasada: { tone: 'atraso', texto: 'Atrasada' },
  a_confirmar: { tone: 'alerta', texto: 'A confirmar' },
}

export function StatusBadge({ status }: { status: StatusConta }) {
  const { tone, texto } = STATUS[status]
  return <Badge tone={tone}>{texto}</Badge>
}
