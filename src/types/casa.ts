import type { TipoConta } from './conta'

export type PapelMembro = 'administrador' | 'membro'

/** Pessoa com acesso ao app (tem login). */
export interface Membro {
  id: string
  nome: string
  papel: PapelMembro
  /** E-mail do login; é por ele que o convite chega. */
  email: string
  /** Convidado que ainda não aceitou o convite (não entrou no app). */
  convitePendente?: boolean
  /**
   * Saiu da casa. A pessoa não é apagada: as contas antigas continuam no nome dela
   * ("Carlos (saiu)"), e o histórico de quem pagou o quê não se perde.
   */
  removido?: boolean
}

/** Avisos que cada pessoa escolhe receber. Preferência pessoal: não vale para a casa toda. */
export interface PreferenciasAvisos {
  /** Lembrete 3 dias antes do vencimento das contas dela. */
  antesDoVencimento: boolean
  /** Alerta de conta que veio muito acima do normal (o cartão do Início). */
  foraDoPadrao: boolean
}

export interface Casa {
  id: string
  nome: string
  /** Inclui quem saiu (removido) e convites pendentes. A contagem fica em lib/casa (pessoasUsandoOApp). */
  membros: Membro[]
  /** Opcional: só é usada para calcular o % da renda comprometido. */
  rendaMensal?: number
  /**
   * Tipos padrão que esta casa escondeu da lista (ex.: quem não tem condomínio).
   * Esconder, não apagar: os tipos padrão são usados nos cálculos e podem voltar a qualquer hora.
   */
  tiposOcultos?: TipoConta[]
}
