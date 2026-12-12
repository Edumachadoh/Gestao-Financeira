import type { CategoriaPersonalizada, Conta, DataISO, MesISO, TipoDaConta } from '../types'
import { statusAtual, multaEJuros } from './contasDoMes'
import { somarMeses } from './mes'
import { somarReais } from './moeda'
import { nomeDaConta, TIPOS_CONTA } from './tiposConta'

export interface TotalMensal {
  mes: MesISO
  total: number
}

/** Os N meses que terminam em `fim` (inclusive), do mais antigo ao mais recente. */
export function mesesDoPeriodo(fim: MesISO, quantidade: number): MesISO[] {
  return Array.from({ length: quantidade }, (_, i) => somarMeses(fim, i - quantidade + 1))
}

/** Total de cada mês do período. Mês sem nenhuma conta aparece com 0 (e não some do gráfico). */
export function totaisMensais(contas: Conta[], meses: MesISO[]): TotalMensal[] {
  return meses.map((mes) => ({
    mes,
    total: somarReais(contas.filter((c) => c.competencia === mes).map((c) => c.valor)),
  }))
}

/**
 * Marcas "redondas" do eixo de valores: 0, 500, 1.000, 1.500, 2.000.
 * O automático do Recharts divide o máximo em partes iguais e gera marcas como R$ 650 e
 * R$ 1,3 mil, difíceis de ler. Aqui o passo é sempre 1, 2, 2,5 ou 5 × uma potência de 10.
 */
export function marcasDoEixo(maximo: number, quantasMarcas = 4): number[] {
  if (maximo <= 0) return [0]
  const bruto = maximo / quantasMarcas
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto)!
  const marcas: number[] = []
  for (let v = 0; v < maximo + passo; v += passo) marcas.push(v)
  return marcas
}

export interface ResumoAtrasos {
  /** Pagas depois do vencimento. */
  pagasComAtraso: number
  /** Vencidas e ainda não pagas (hoje). */
  emAberto: number
  total: number
}

/** Atrasos no período: contas pagas depois do vencimento + contas vencidas ainda em aberto. */
export function contarAtrasos(contas: Conta[], hoje: DataISO): ResumoAtrasos {
  const pagasComAtraso = contas.filter((c) => c.dataPagamento && c.dataPagamento > c.vencimento).length
  const emAberto = contas.filter((c) => statusAtual(c, hoje) === 'atrasada').length
  return { pagasComAtraso, emAberto, total: pagasComAtraso + emAberto }
}

export function totalMultasEJuros(contas: Conta[]): number {
  return somarReais(contas.map(multaEJuros))
}

export interface Participacao {
  /** Agrupa: tipo padrão, id da categoria da família, ou "outros". */
  chave: string
  nome: string
  tipo: TipoDaConta
  total: number
  /** Fração do total do período (0 a 1). */
  fracao: number
  /** Conta mais recente do grupo: é ela que abre ao tocar na linha (tela de detalhe). */
  ultimaContaId: string
}

/**
 * "Para onde vai o dinheiro": quanto cada tipo pesou no período, do maior para o menor.
 * "Outros" fica agrupado (as descrições soltas virariam dezenas de linhas pequenas).
 */
export function participacaoPorTipo(contas: Conta[], categorias: CategoriaPersonalizada[]): Participacao[] {
  const grupos = new Map<string, { nome: string; tipo: TipoDaConta; valores: number[]; ultima: Conta }>()
  for (const c of contas) {
    const chave = c.tipo === 'personalizada' ? `cat:${c.categoriaId}` : c.tipo
    const nome = c.tipo === 'outros' ? TIPOS_CONTA.outros.label : nomeDaConta(c, categorias)
    const g = grupos.get(chave) ?? { nome, tipo: c.tipo, valores: [], ultima: c }
    g.valores.push(c.valor)
    if (c.competencia > g.ultima.competencia) g.ultima = c
    grupos.set(chave, g)
  }
  const totalGeral = somarReais(contas.map((c) => c.valor))
  return [...grupos.entries()]
    .map(([chave, g]) => {
      const total = somarReais(g.valores)
      return {
        chave,
        nome: g.nome,
        tipo: g.tipo,
        total,
        fracao: totalGeral > 0 ? total / totalGeral : 0,
        ultimaContaId: g.ultima.id,
      }
    })
    .sort((a, b) => b.total - a.total)
}
