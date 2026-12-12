import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { marcasDoEixo } from '../../lib/analises'
import { formatarMoedaCompacta } from '../../lib/formatacao'
import { nomeCurtoDoMes, nomeDoMes } from '../../lib/mes'
import type { MesISO } from '../../types'

export interface PontoGrafico {
  mes: MesISO
  valor: number
}

interface GraficoHistoricoProps {
  pontos: PontoGrafico[]
  media: number
  /** Como escrever um valor ("260 kWh", "R$ 188,40"). */
  formatar: (v: number) => string
  /** Consumo em azul (cor de "consumo" do app); valor em R$ no verde dos gráficos. */
  cor: 'consumo' | 'grafico'
}

const COR = {
  grade: 'var(--color-borda)',
  textoSec: 'var(--color-texto-sec)',
  media: 'var(--color-texto)',
  hover: 'var(--color-neutro-fundo)',
}

/**
 * Barras dos últimos meses + linha tracejada da média (regra da especificação).
 * A linha é tracejada e em tom de texto, não numa cor de série: é uma referência, não um dado.
 * O valor da média fica numa chave logo acima do gráfico, com o mesmo traço da linha.
 */
export function GraficoHistorico({ pontos, media, formatar, cor }: GraficoHistoricoProps) {
  const marcas = marcasDoEixo(Math.max(...pontos.map((p) => p.valor), media))
  const formatarEixo = cor === 'grafico' ? formatarMoedaCompacta : (v: number) => String(v)

  return (
    <div className="flex flex-col gap-2">
      {/* Chave da linha fora do gráfico: escrita em cima das barras, o texto cobria os dados. */}
      <p className="flex items-center gap-2 text-sm text-texto-sec">
        <span aria-hidden="true" className="w-5 border-t-[1.5px] border-dashed border-texto" />
        Média do período: <span className="valor font-semibold text-texto">{formatar(media)}</span>
      </p>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={pontos} margin={{ top: 16, right: 4, bottom: 0, left: 0 }} barCategoryGap="25%">
            <CartesianGrid vertical={false} stroke={COR.grade} />
            <XAxis
              dataKey="mes"
              tickFormatter={(m: MesISO) => nomeCurtoDoMes(m)}
              tick={{ fill: COR.textoSec, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: COR.grade }}
            />
            <YAxis
              width={cor === 'grafico' ? 68 : 44}
              ticks={marcas}
              domain={[0, marcas.at(-1) ?? 0]}
              tickFormatter={formatarEixo}
              tick={{ fill: COR.textoSec, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: COR.hover }}
              content={(props: TooltipContentProps) => <Dica {...props} formatar={formatar} />}
            />
            <Bar
              dataKey="valor"
              fill={`var(--color-${cor})`}
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            {/* Depois das barras no código: a linha fica por cima delas. */}
            <ReferenceLine y={media} stroke={COR.media} strokeDasharray="5 4" strokeWidth={1.5} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function Dica({ active, payload, formatar }: TooltipContentProps & { formatar: (v: number) => string }) {
  const ponto = payload?.[0]?.payload as PontoGrafico | undefined
  if (!active || !ponto) return null
  return (
    <div className="rounded-lg border border-borda bg-superficie px-3 py-2 text-sm shadow-md">
      <p className="text-texto-sec">{nomeDoMes(ponto.mes)}</p>
      <p className="valor font-semibold">{formatar(ponto.valor)}</p>
    </div>
  )
}
