import type { ReactNode } from 'react'
import { formatarDataCurta, formatarMoeda } from '../../lib/formatacao'
import type { Conta } from '../../types'
import { StatusBadge } from '../ui/Badge'
import { TipoContaIcon } from './TipoContaIcon'

interface ContaItemProps {
  conta: Conta
  /** Nome já resolvido (tipo, descrição de "Outros" ou categoria da família). */
  nome: string
  responsavel?: string
  /** Ações abaixo da linha (ex.: "Marcar como paga"). */
  children?: ReactNode
}

/** Linha de uma conta a pagar: ícone, nome, vencimento, quem paga, valor e status. */
export function ContaItem({ conta, nome, responsavel, children }: ContaItemProps) {
  const atrasada = conta.status === 'atrasada'
  const data = formatarDataCurta(conta.vencimento)
  return (
    <li className="flex gap-3 p-4">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fundo text-texto-sec"
      >
        <TipoContaIcon tipo={conta.tipo} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate font-semibold">{nome}</p>
          <p className="valor shrink-0 font-semibold">{formatarMoeda(conta.valor)}</p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className={atrasada ? 'text-sm font-medium text-atraso' : 'text-sm text-texto-sec'}>
            {atrasada ? `Venceu em ${data}` : `Vence em ${data}`}
            {responsavel && ` · ${responsavel}`}
          </p>
          <StatusBadge status={conta.status} />
        </div>
        {children}
      </div>
    </li>
  )
}
