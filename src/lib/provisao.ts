import type { DataISO, Provisao } from '../types'
import { mesDaData, mesesEntre } from './mes'
import { centavosParaReais, somarReais, subtrairReais } from './moeda'
import { limparEspacos } from './texto'

/**
 * Quantos meses ainda dá para guardar até o vencimento, CONTANDO o mês atual (ponto 8):
 * em 02/12/2026, algo que vence em 31/01/2027 tem 2 meses (dezembro e janeiro).
 * Vence neste mês → 1. Já venceu em mês anterior → 0 ou menos.
 */
export function mesesParaGuardar(hoje: DataISO, vencimento: DataISO): number {
  return mesesEntre(mesDaData(hoje), mesDaData(vencimento)) + 1
}

export function faltaGuardar(p: Provisao): number {
  return Math.max(0, subtrairReais(p.valorTotal, p.valorGuardado))
}

/**
 * Regra da especificação: (valorTotal − valorGuardado) ÷ meses até o vencimento.
 * - Arredonda o centavo PARA CIMA: arredondando para baixo, a soma dos meses ficaria
 *   alguns centavos abaixo do total, e no vencimento faltaria dinheiro.
 * - Vence neste mês ou já venceu: o que falta precisa ser guardado agora, de uma vez
 *   (e sem divisão por zero).
 */
export function guardarPorMes(p: Provisao, hoje: DataISO): number {
  const falta = faltaGuardar(p)
  if (falta === 0) return 0
  const meses = mesesParaGuardar(hoje, p.vencimento)
  if (meses <= 1) return falta
  return Math.ceil(Math.round(falta * 100) / meses) / 100
}

export function totalPorMes(provisoes: Provisao[], hoje: DataISO): number {
  return somarReais(provisoes.map((p) => guardarPorMes(p, hoje)))
}

export type SituacaoProvisao = 'completa' | 'vencida' | 'guardando'

export function situacao(p: Provisao, hoje: DataISO): SituacaoProvisao {
  if (faltaGuardar(p) === 0) return 'completa'
  if (p.vencimento < hoje) return 'vencida'
  return 'guardando'
}

/**
 * Registra dinheiro guardado (ou retirado, com valor negativo: é assim que o "Desfazer"
 * funciona). O guardado nunca fica negativo.
 */
export function guardar(p: Provisao, valor: number): Provisao {
  return { ...p, valorGuardado: Math.max(0, somarReais([p.valorGuardado, valor])) }
}

// ---------- Cadastro ----------

export const MAX_NOME_PROVISAO = 40

export interface FormNovaProvisao {
  nome: string
  valorCentavos: number | null
  vencimento: DataISO | ''
  /** Opcional: quanto já está separado hoje. */
  guardadoCentavos: number | null
}

export type ErrosNovaProvisao = Partial<Record<'nome' | 'valor' | 'vencimento' | 'guardado', string>>

export type ResultadoProvisao =
  | { ok: true; dados: Omit<Provisao, 'id'> }
  | { ok: false; erros: ErrosNovaProvisao }

/** Preenche o formulário com uma provisão existente (para editar). */
export function formDeProvisao(p: Provisao): FormNovaProvisao {
  return {
    nome: p.nome,
    valorCentavos: Math.round(p.valorTotal * 100),
    vencimento: p.vencimento,
    guardadoCentavos: p.valorGuardado > 0 ? Math.round(p.valorGuardado * 100) : null,
  }
}

/**
 * Valida o cadastro e a edição.
 * `vencimentoOriginal` (só na edição): uma provisão que já venceu pode ter outros campos
 * corrigidos sem a pessoa ser obrigada a mudar a data. Só uma data passada NOVA é recusada.
 */
export function validarNovaProvisao(
  form: FormNovaProvisao,
  hoje: DataISO,
  vencimentoOriginal?: DataISO,
): ResultadoProvisao {
  const erros: ErrosNovaProvisao = {}
  const nome = limparEspacos(form.nome)
  if (nome === '') erros.nome = 'Dê um nome, por exemplo: IPVA.'
  else if (nome.length > MAX_NOME_PROVISAO) erros.nome = `Use no máximo ${MAX_NOME_PROVISAO} letras.`

  if (!form.valorCentavos) erros.valor = 'Digite quanto vai custar.'

  if (!form.vencimento) erros.vencimento = 'Informe quando vence.'
  // Provisão é para o futuro: uma data passada é quase sempre erro de digitação do ano.
  else if (form.vencimento < hoje && form.vencimento !== vencimentoOriginal) {
    erros.vencimento = 'Essa data já passou. Confira o ano.'
  }

  if (form.guardadoCentavos && form.valorCentavos && form.guardadoCentavos > form.valorCentavos) {
    erros.guardado = 'O valor guardado não pode passar do valor total.'
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros }
  return {
    ok: true,
    dados: {
      nome,
      valorTotal: centavosParaReais(form.valorCentavos!),
      vencimento: form.vencimento as DataISO,
      valorGuardado: centavosParaReais(form.guardadoCentavos ?? 0),
    },
  }
}
