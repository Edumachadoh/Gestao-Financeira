import type { CategoriaPersonalizada, Conta, TipoConta, UnidadeConsumo } from '../types'

interface InfoTipo {
  label: string
  /** Só luz, água e gás têm consumo medido. */
  unidade?: UnidadeConsumo
  /**
   * Se o interruptor "Repete todo mês" já vem ligado ao escolher o tipo. Contas fixas
   * (aluguel, luz, parcela...) quase sempre repetem; compras e IPTU quase nunca. Acertar o
   * padrão poupa um toque na maioria dos cadastros.
   */
  recorrentePadrao: boolean
}

/**
 * Ordem = ordem dos chips na tela: contas da casa primeiro, depois gastos do dia a dia
 * e dívidas. "Outros" fica fora da LISTA_TIPOS de propósito: na tela ele aparece sempre
 * por último, depois das categorias criadas pela família.
 */
export const TIPOS_CONTA: Record<TipoConta, InfoTipo> = {
  luz: { label: 'Luz', unidade: 'kWh', recorrentePadrao: true },
  agua: { label: 'Água', unidade: 'm³', recorrentePadrao: true },
  gas: { label: 'Gás', unidade: 'm³', recorrentePadrao: true },
  internet: { label: 'Internet', recorrentePadrao: true },
  aluguel: { label: 'Aluguel', recorrentePadrao: true },
  condominio: { label: 'Condomínio', recorrentePadrao: true },
  celular: { label: 'Celular', recorrentePadrao: true },
  streaming: { label: 'Streaming', recorrentePadrao: true },
  iptu: { label: 'IPTU', recorrentePadrao: false },
  alimentacao: { label: 'Alimentação', recorrentePadrao: false },
  roupas: { label: 'Roupas', recorrentePadrao: false },
  farmacia: { label: 'Farmácia', recorrentePadrao: false },
  financiamento: { label: 'Financiamento', recorrentePadrao: true },
  parcela: { label: 'Parcela', recorrentePadrao: true },
  outros: { label: 'Outros', recorrentePadrao: false },
}

/** Todos os tipos padrão, menos "Outros" (que vai no fim da lista). */
export const LISTA_TIPOS = (Object.keys(TIPOS_CONTA) as TipoConta[]).filter((t) => t !== 'outros')

export function ehTipoPadrao(chave: string): chave is TipoConta {
  return Object.hasOwn(TIPOS_CONTA, chave)
}

export function unidadeDoTipo(chave: string): UnidadeConsumo | undefined {
  return ehTipoPadrao(chave) ? TIPOS_CONTA[chave].unidade : undefined
}

/**
 * Nome para mostrar uma conta em listas e avisos:
 * categoria da família → nome dela · "Outros" → a descrição · demais → nome do tipo.
 */
export function nomeDaConta(
  conta: Pick<Conta, 'tipo' | 'categoriaId' | 'descricao'>,
  categorias: CategoriaPersonalizada[],
): string {
  if (conta.tipo === 'personalizada') {
    return categorias.find((c) => c.id === conta.categoriaId)?.nome ?? 'Categoria removida'
  }
  if (conta.tipo === 'outros' && conta.descricao) return conta.descricao
  return TIPOS_CONTA[conta.tipo].label
}
