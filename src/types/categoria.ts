/** Categoria criada pela família (ex.: "Academia", "Escola das crianças"). */
export interface CategoriaPersonalizada {
  id: string
  nome: string
  /** Se "Repete todo mês" já vem ligado ao escolher esta categoria. */
  recorrentePadrao: boolean
  /**
   * "Excluir" uma categoria arquiva em vez de apagar (soft delete): ela some da lista de
   * escolha, mas as contas antigas continuam mostrando o nome dela no histórico. Apagar de
   * verdade deixaria essas contas órfãs ("Categoria removida").
   */
  arquivada?: boolean
}
