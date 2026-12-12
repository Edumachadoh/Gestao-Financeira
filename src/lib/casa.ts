import type { Membro, PapelMembro } from '../types'
import { centavosParaReais } from './moeda'
import { limparEspacos } from './texto'

export const MAX_NOME_CASA = 40
export const MAX_NOME_PESSOA = 40

// ---------- Pessoas ----------

/** Quem ainda faz parte da casa (inclui convites pendentes). Removidos ficam só para o histórico. */
export function membrosAtivos(membros: Membro[]): Membro[] {
  return membros.filter((m) => !m.removido)
}

/**
 * Quantas pessoas usam o app: quem aceitou o convite e não saiu.
 * É calculado, não digitado: a contagem acompanha sozinha cada entrada e saída.
 * Trade-off: criança ou idoso sem celular não conta. Se um dia o número for usado em
 * cálculos ("gasto por pessoa"), será preciso cadastrar moradores que não usam o app.
 */
export function pessoasUsandoOApp(membros: Membro[]): number {
  return membros.filter((m) => !m.removido && !m.convitePendente).length
}

/**
 * Nome exibido como responsável de uma conta. A conta de quem saiu continua no nome dela
 * (o histórico não pode mudar de dono), com "(saiu)" para ninguém achar que ela ainda paga.
 */
export function nomeDoResponsavel(id: string, membros: Membro[]): string | undefined {
  const m = membros.find((x) => x.id === id)
  if (!m) return undefined
  return m.removido ? `${m.nome} (saiu)` : m.nome
}

// ---------- Dados da casa ----------

export interface FormCasa {
  nome: string
  /** null = renda não informada (é opcional). */
  rendaCentavos: number | null
}

export type DadosCasa = { nome: string; rendaMensal?: number }
type ErrosCasa = Partial<Record<'nome', string>>

export function validarCasa(form: FormCasa): { ok: true; dados: DadosCasa } | { ok: false; erros: ErrosCasa } {
  const nome = limparEspacos(form.nome)
  if (nome === '') return { ok: false, erros: { nome: 'Dê um nome para a casa, por exemplo: Casa da Ana.' } }
  if (nome.length > MAX_NOME_CASA) return { ok: false, erros: { nome: `Use no máximo ${MAX_NOME_CASA} letras.` } }
  return {
    ok: true,
    dados: {
      nome,
      // Renda vazia some do objeto (em vez de virar 0): 0 diria "a casa não tem renda".
      ...(form.rendaCentavos ? { rendaMensal: centavosParaReais(form.rendaCentavos) } : {}),
    },
  }
}

// ---------- Convite ----------

export interface FormConvite {
  nome: string
  email: string
  papel: PapelMembro
}

export type DadosConvite = FormConvite
type ErrosConvite = Partial<Record<'nome' | 'email', string>>

/**
 * Verificação de e-mail propositalmente simples: "algo@algo.algo". Regex "completa" de e-mail
 * recusa endereços válidos; a prova real de que o e-mail existe é o convite chegar.
 */
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validarConvite(
  form: FormConvite,
  membros: Membro[],
): { ok: true; dados: DadosConvite } | { ok: false; erros: ErrosConvite } {
  const erros: ErrosConvite = {}
  const nome = limparEspacos(form.nome)
  // E-mail é comparado sem maiúsculas: Ana@Gmail.com e ana@gmail.com são a mesma caixa.
  const email = form.email.trim().toLowerCase()

  if (nome === '') erros.nome = 'Escreva o nome da pessoa.'
  else if (nome.length > MAX_NOME_PESSOA) erros.nome = `Use no máximo ${MAX_NOME_PESSOA} letras.`

  if (email === '') erros.email = 'Escreva o e-mail da pessoa. É para ele que vai o convite.'
  else if (!FORMATO_EMAIL.test(email)) erros.email = 'Confira o e-mail. Ele precisa ser assim: nome@exemplo.com.'
  // Quem saiu pode ser convidado de novo (o serviço reativa a mesma pessoa).
  else if (membrosAtivos(membros).some((m) => m.email.toLowerCase() === email))
    erros.email = 'Esta pessoa já faz parte da casa.'

  if (Object.keys(erros).length > 0) return { ok: false, erros }
  return { ok: true, dados: { nome, email, papel: form.papel } }
}
