import { ChevronDown } from 'lucide-react'
import { multaEJuros } from '../../lib/contasDoMes'
import { formatarDataCurta, formatarMoeda } from '../../lib/formatacao'
import type { Conta } from '../../types'
import { TipoContaIcon } from './TipoContaIcon'

interface PagasResumoProps {
  pagas: Conta[]
  total: number
  nomeDe: (conta: Conta) => string
}

/**
 * Resumo das pagas: fechado mostra só quantidade e total, aberto mostra a lista.
 * <details>/<summary> nativos: abrem e fecham sem JavaScript, funcionam com teclado e
 * o leitor de tela anuncia "recolhido/expandido" sozinho.
 */
export function PagasResumo({ pagas, total, nomeDe }: PagasResumoProps) {
  if (pagas.length === 0) return null
  return (
    <details className="group rounded-card border border-borda bg-superficie">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-card p-4 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col">
          <span className="font-semibold">Pagas</span>
          <span className="text-sm text-texto-sec">
            {pagas.length} {pagas.length === 1 ? 'conta' : 'contas'}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span className="valor font-semibold text-primaria">{formatarMoeda(total)}</span>
          <ChevronDown aria-hidden="true" className="size-5 text-texto-sec transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <ul className="divide-y divide-borda border-t border-borda">
        {pagas.map((c) => {
          const multa = multaEJuros(c)
          return (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <TipoContaIcon tipo={c.tipo} className="size-5 shrink-0 text-texto-sec" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{nomeDe(c)}</p>
                <p className="text-sm text-texto-sec">
                  Paga em {c.dataPagamento ? formatarDataCurta(c.dataPagamento) : '—'}
                </p>
                {multa > 0 && (
                  <p className="text-sm font-medium text-alerta">+ {formatarMoeda(multa)} de multa e juros</p>
                )}
              </div>
              <p className="valor shrink-0 font-medium">{formatarMoeda(c.valor)}</p>
            </li>
          )
        })}
      </ul>
    </details>
  )
}
