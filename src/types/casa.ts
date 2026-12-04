import type { TipoConta } from './conta'

export type PapelMembro = 'administrador' | 'membro'

/** Pessoa com acesso ao app (tem login). */
export interface Membro {
  id: string
  nome: string
  papel: PapelMembro
}

export interface Casa {
  id: string
  nome: string
  /**
   * Quantas pessoas moram na casa. É diferente de `membros`: uma criança mora,
   * mas não tem login. (Campo acrescentado à especificação, ponto 4.)
   */
  numeroPessoas: number
  membros: Membro[]
  /** Opcional: só é usada para calcular o % da renda comprometido. */
  rendaMensal?: number
  /**
   * Tipos padrão que esta casa escondeu da lista (ex.: quem não tem condomínio).
   * Esconder, não apagar: os tipos padrão são usados nos cálculos e podem voltar a qualquer hora.
   */
  tiposOcultos?: TipoConta[]
}
