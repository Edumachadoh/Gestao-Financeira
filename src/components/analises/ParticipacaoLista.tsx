import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Participacao } from '../../lib/analises'
import { formatarMoeda, formatarPercentual } from '../../lib/formatacao'
import { TipoContaIcon } from '../contas/TipoContaIcon'

/**
 * "Para onde vai o dinheiro": barras horizontais ordenadas da maior para a menor.
 * Trade-off: uma pizza é o clássico para "parte de um todo", mas com 10+ fatias ninguém
 * compara ângulos; barras lado a lado se leem de relance e os nomes cabem inteiros.
 * Feito em HTML (não Recharts): é uma lista, e assim o leitor de tela lê nome, valor e %.
 * A barra é decorativa (aria-hidden): o número escrito ao lado já diz tudo.
 *
 * Cada linha inteira é um link para o detalhe da conta mais recente daquele tipo
 * (alvo de toque grande; a seta indica que abre outra tela).
 */
export function ParticipacaoLista({ itens }: { itens: Participacao[] }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {itens.map((p) => (
        <li key={p.chave}>
          <Link
            to={`/contas/${p.ultimaContaId}`}
            className="flex items-center gap-2 rounded-xl px-2 py-2 transition-colors hover:bg-neutro-fundo"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex items-center gap-2">
                <TipoContaIcon tipo={p.tipo} className="size-4 shrink-0 text-texto-sec" />
                <span className="flex-1 truncate">{p.nome}</span>
                <span className="valor text-sm">{formatarMoeda(p.total)}</span>
                <span className="valor w-12 text-right text-sm font-semibold">{formatarPercentual(p.fracao)}</span>
              </span>
              <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-neutro-fundo">
                {/* Largura mínima de 2px: um gasto pequeno ainda aparece como um tracinho, não some. */}
                <span
                  className="block h-full min-w-0.5 rounded-full bg-grafico"
                  style={{ width: `${p.fracao * 100}%` }}
                />
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-texto-sec" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
