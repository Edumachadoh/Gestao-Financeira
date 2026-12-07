import { ChevronRight, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import type { Anomalia } from '../../lib/anomalia'
import { formatarMoeda } from '../../lib/formatacao'
import type { Conta } from '../../types'
import { TipoContaIcon } from './TipoContaIcon'

interface AlertasAnomaliaProps {
  anomalias: Anomalia[]
  nomeDe: (conta: Conta) => string
}

/** "Luz veio 32% acima do mês passado"; sem mês anterior para comparar, "acima do padrão". */
function titulo({ variacao }: Anomalia, nome: string): string {
  return variacao !== undefined && variacao > 0
    ? `${nome} veio ${variacao}% acima do mês passado`
    : `${nome} veio acima do padrão`
}

/**
 * Um cartão só, compacto, com uma linha por conta fora do padrão. Escolhido em vez de um
 * alerta grande por conta para o Início não virar uma pilha de avisos quando vários
 * valores sobem juntos (ex.: reajuste de tarifas no mesmo mês).
 * Cada linha inteira é um link para o detalhe ("por que subiu?").
 */
export function AlertasAnomalia({ anomalias, nomeDe }: AlertasAnomaliaProps) {
  if (anomalias.length === 0) return null
  const qtd = anomalias.length
  return (
    <section aria-labelledby="alertas-titulo" className="rounded-card bg-alerta-fundo">
      <h2 id="alertas-titulo" className="flex items-center gap-2 px-4 pt-3 pb-1 font-sans text-sm font-semibold text-alerta">
        <TriangleAlert aria-hidden="true" className="size-4" />
        {qtd === 1 ? 'Conta acima do padrão' : `${qtd} contas acima do padrão`}
      </h2>
      <ul className="divide-y divide-alerta/15">
        {anomalias.map((a) => (
          <li key={a.conta.id}>
            <Link
              to={`/contas/${a.conta.id}`}
              className="flex min-h-12 items-center gap-3 rounded-card px-4 py-2.5 transition-colors hover:bg-alerta/5"
            >
              <TipoContaIcon tipo={a.conta.tipo} className="size-5 shrink-0 text-alerta" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold text-texto">{titulo(a, nomeDe(a.conta))}</span>
                <span className="text-sm text-texto-sec">
                  {formatarMoeda(a.conta.valor)}
                  {a.valorAnterior !== undefined && ` · era ${formatarMoeda(a.valorAnterior)}`}
                </span>
              </span>
              {/* Seta: indica que a linha abre o detalhe ("por que subiu?"). */}
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-alerta" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="px-4 pt-1 pb-3 text-xs text-texto-sec">Comparado com a média dos últimos 6 meses.</p>
    </section>
  )
}
