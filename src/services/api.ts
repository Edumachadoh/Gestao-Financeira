import type { Conta, DataISO, Membro, NovaConta } from '../types'

/**
 * Contrato da camada de dados. As telas só conhecem esta interface, nunca o mock nem o
 * fetch. Para ligar o back-end basta escrever uma `httpApi` que implemente a mesma
 * interface e trocar a exportação em services/index.ts. As telas não mudam.
 *
 * Tudo devolve Promise, mesmo no mock, para que as telas já tratem carregamento e erro
 * como vão precisar tratar com a rede de verdade.
 *
 * Cresce a cada tela: a Fase 2 completa acrescenta listarContas, confirmarConta etc.
 */
export interface Api {
  /** Data de hoje (AAAA-MM-DD). No mock é fixa, para os dados de exemplo continuarem coerentes. */
  hoje(): DataISO
  usuarioAtual(): Promise<Membro>
  listarMembros(): Promise<Membro[]>
  /** POST /contas: o servidor define id e status. */
  criarConta(nova: NovaConta): Promise<Conta>
}
