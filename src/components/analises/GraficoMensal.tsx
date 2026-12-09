import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { BarShapeProps, TooltipContentProps } from 'recharts'
import { marcasDoEixo, type TotalMensal } from '../../lib/analises'
import { formatarMoeda, formatarMoedaCompacta } from '../../lib/formatacao'
import { nomeCurtoDoMes, nomeDoMes } from '../../lib/mes'
import { MESES_PREVISAO } from '../../lib/previsao'
import type { MesISO } from '../../types'

/*
 * Cores lidas dos tokens do tema (src/styles/index.css). O Recharts desenha SVG e recebe a cor
 * como atributo, então não dá para usar as classes do Tailwind; var(--…) funciona em atributos SVG.
 */
const COR = {
  barra: 'var(--color-grafico)',
  previsaoFundo: 'var(--color-primaria-suave)',
  grade: 'var(--color-borda)',
  textoSec: 'var(--color-texto-sec)',
  destaqueHover: 'var(--color-neutro-fundo)',
}

interface Ponto {
  mes: MesISO
  total: number
  previsao: boolean
}

interface GraficoMensalProps {
  totais: TotalMensal[]
  /** Mês e valor previstos; null quando ainda não há histórico suficiente. */
  previsao: { mes: MesISO; total: number } | null
}

/**
 * Total de cada mês em barras + a previsão do próximo como uma barra tracejada.
 * Escolhas (regras de visualização):
 * - uma série só, então uma cor só e nenhuma caixa de legenda: o título já diz o que é;
 *   a previsão se diferencia pelo traço, não por outra cor (funciona para daltônicos e impresso);
 * - eixo Y começa no zero: barra encurtada exageraria as diferenças entre meses;
 * - nenhum número em cima de cada barra (poluiria); o valor exato aparece ao tocar/passar o mouse
 *   e na tabela logo abaixo.
 */
export function GraficoMensal({ totais, previsao }: GraficoMensalProps) {
  const dados: Ponto[] = [
    ...totais.map((t) => ({ ...t, previsao: false })),
    ...(previsao ? [{ ...previsao, previsao: true }] : []),
  ]
  const comAno = dados.length > 13 // em 24 meses o mesmo "jan" aparece duas vezes
  const ticks = ticksDoEixo(dados.map((d) => d.mes))
  const marcasY = marcasDoEixo(Math.max(...dados.map((d) => d.total)))

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="20%">
          {/* Grade só horizontal, fina e clara: ajuda a ler o valor sem competir com as barras. */}
          <CartesianGrid vertical={false} stroke={COR.grade} />
          <XAxis
            dataKey="mes"
            ticks={ticks}
            tickFormatter={(m: MesISO) => nomeCurtoDoMes(m, comAno)}
            tick={{ fill: COR.textoSec, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: COR.grade }}
          />
          <YAxis
            width={68}
            ticks={marcasY}
            domain={[0, marcasY.at(-1) ?? 0]}
            tickFormatter={formatarMoedaCompacta}
            tick={{ fill: COR.textoSec, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={DicaDoMes} cursor={{ fill: COR.destaqueHover }} />
          <Bar
            dataKey="total"
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            fill={COR.barra}
            shape={BarraDoMes}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/**
 * Quais meses ganham rótulo no eixo X. Contado a partir do fim, para o mês atual e a previsão
 * (o que mais interessa) sempre terem nome; os demais pulam de 2 em 2 ou de 4 em 4 para os
 * rótulos não se atropelarem na tela de 390 px.
 */
function ticksDoEixo(meses: MesISO[]): MesISO[] {
  const passo = meses.length <= 7 ? 1 : meses.length <= 13 ? 2 : 4
  return meses.filter((_, i) => (meses.length - 1 - i) % passo === 0)
}

/** Barra do mês: cheia para o que aconteceu; clara com contorno tracejado para a previsão. */
function BarraDoMes(props: BarShapeProps) {
  const ponto = props.payload as Ponto
  if (!ponto.previsao) return <Rectangle {...props} />
  return <Rectangle {...props} fill={COR.previsaoFundo} stroke={COR.barra} strokeWidth={1.5} strokeDasharray="4 3" />
}

function DicaDoMes({ active, payload }: TooltipContentProps) {
  const ponto = payload?.[0]?.payload as Ponto | undefined
  if (!active || !ponto) return null
  return (
    <div className="rounded-lg border border-borda bg-superficie px-3 py-2 text-sm shadow-md">
      <p className="text-texto-sec">{ponto.previsao ? `Previsão para ${nomeDoMes(ponto.mes)}` : nomeDoMes(ponto.mes)}</p>
      <p className="valor font-semibold">{formatarMoeda(ponto.total)}</p>
      {ponto.previsao && <p className="text-xs text-texto-sec">Média dos últimos {MESES_PREVISAO} meses</p>}
    </div>
  )
}
