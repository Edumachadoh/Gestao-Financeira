import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import type { Decomposicao } from '../../lib/detalheConta'
import { formatarConsumo } from '../../lib/detalheConta'
import { formatarMoeda } from '../../lib/formatacao'
import type { UnidadeConsumo } from '../../types'

interface Mes {
  nome: string
  valor: number
  consumo: number
}

interface PorQueMudouProps {
  anterior: Mes
  atual: Mes
  unidade: UnidadeConsumo
  decomposicao: Decomposicao
}

/** +R$ 40,50 / −R$ 12,00 (sinal de menos de verdade, não hífen: o leitor de tela lê "menos"). */
const comSinal = (v: number) => `${v < 0 ? '−' : '+'}${formatarMoeda(Math.abs(v))}`

/**
 * "Por que a conta subiu?": a diferença entre os meses separada em duas causas.
 * - Consumo (azul): a casa gastou mais kWh/m³. Isso a família controla.
 * - Tarifa (laranja): o preço por kWh/m³ mudou. Isso vem de fora (reajuste, bandeira).
 * Separar as duas responde a pergunta que a pessoa realmente tem: "a culpa foi nossa?".
 *
 * Barra empilhada: mês anterior (cinza) + cada aumento na sua cor = mês atual. Só aparece
 * quando as duas parcelas somam (são ≥ 0); com uma parcela negativa, uma barra empilhada
 * enganaria, e as linhas abaixo já contam a história.
 * As cores nunca carregam a informação sozinhas: cada linha tem o nome escrito.
 */
export function PorQueMudou({ anterior, atual, unidade, decomposicao: d }: PorQueMudouProps) {
  const diferenca = atual.valor - anterior.valor
  const mostrarBarra = d.efeitoConsumo >= 0 && d.efeitoTarifa >= 0 && atual.valor > 0
  const pct = (v: number) => `${(v / atual.valor) * 100}%`
  const consumoDif = atual.consumo - anterior.consumo
  const titulo =
    diferenca > 0 ? 'Por que a conta subiu?' : diferenca < 0 ? 'Por que a conta desceu?' : 'O que mudou?'

  return (
    <section aria-labelledby="por-que" className="flex flex-col gap-3 rounded-card border border-borda bg-superficie p-4">
      <h2 id="por-que" className="text-lg font-semibold">
        {titulo}
      </h2>

      {mostrarBarra && (
        <div aria-hidden="true" className="flex h-4 gap-0.5 overflow-hidden rounded-md">
          <span className="bg-borda-campo" style={{ width: pct(anterior.valor) }} />
          {d.efeitoConsumo > 0 && <span className="bg-consumo" style={{ width: pct(d.efeitoConsumo) }} />}
          {d.efeitoTarifa > 0 && <span className="bg-tarifa" style={{ width: pct(d.efeitoTarifa) }} />}
        </div>
      )}

      <dl className="flex flex-col divide-y divide-borda">
        <Linha
          cor="bg-borda-campo"
          titulo={anterior.nome}
          detalhe={`${formatarConsumo(anterior.consumo, unidade)} × ${formatarMoeda(d.tarifaAnterior)}`}
          valor={formatarMoeda(anterior.valor)}
        />
        <Linha
          cor="bg-consumo"
          titulo={d.efeitoConsumo >= 0 ? 'Consumo maior' : 'Consumo menor'}
          detalhe={`${consumoDif >= 0 ? '+' : '−'}${formatarConsumo(Math.abs(consumoDif), unidade)} que no mês anterior`}
          valor={comSinal(d.efeitoConsumo)}
        />
        <Linha
          cor="bg-tarifa"
          titulo={d.efeitoTarifa >= 0 ? 'Tarifa maior' : 'Tarifa menor'}
          detalhe={`${formatarMoeda(d.tarifaAnterior)} → ${formatarMoeda(d.tarifaAtual)} por ${unidade}`}
          valor={comSinal(d.efeitoTarifa)}
        />
        <Linha
          titulo={atual.nome}
          detalhe={`${formatarConsumo(atual.consumo, unidade)} × ${formatarMoeda(d.tarifaAtual)}`}
          valor={<strong className="font-bold">{formatarMoeda(atual.valor)}</strong>}
          destaque
        />
      </dl>

      <p className="text-sm text-texto-sec">
        Consumo é o quanto a casa gastou. Tarifa é o preço de cada {unidade}, que muda com reajustes e bandeiras.
      </p>
    </section>
  )
}

function Linha({
  cor,
  titulo,
  detalhe,
  valor,
  destaque,
}: {
  cor?: string
  titulo: string
  detalhe: string
  valor: ReactNode
  destaque?: boolean
}) {
  return (
    <div className={cx('flex items-center gap-3 py-2.5', destaque && 'pt-3')}>
      {/* Quadradinho da cor = chave da barra empilhada acima. */}
      <span aria-hidden="true" className={cx('size-3 shrink-0 rounded-sm', cor ?? 'invisible')} />
      <dt className="flex min-w-0 flex-1 flex-col">
        <span className={cx('font-medium', destaque && 'font-semibold')}>{titulo}</span>
        <span className="text-sm text-texto-sec">{detalhe}</span>
      </dt>
      <dd className="valor text-right">{valor}</dd>
    </div>
  )
}
