import type { CategoriaPersonalizada, TipoConta, TipoDaConta } from '../types'
import { limparEspacos, normalizarTexto } from './texto'
import { LISTA_TIPOS, TIPOS_CONTA } from './tiposConta'

/** Até 24 caracteres: cabe em 2 linhas no chip da grade de 4 colunas num celular de 390 px. */
export const MAX_NOME_CATEGORIA = 24

export type ResultadoCategoria = { ok: true; nome: string } | { ok: false; erro: string }

/**
 * Valida o nome de uma categoria (nova ou renomeada). Recusa nome vazio, longo demais
 * ou repetido. A comparação ignora acento e maiúsculas: "farmacia" bate com "Farmácia".
 * - Categorias arquivadas não contam: o nome delas fica livre para reutilizar.
 * - `idIgnorado`: ao renomear, a própria categoria não conta como repetida
 *   (assim dá para trocar só uma maiúscula: "academia" → "Academia").
 */
export function validarNovaCategoria(
  nomeDigitado: string,
  existentes: CategoriaPersonalizada[],
  idIgnorado?: string,
): ResultadoCategoria {
  const nome = limparEspacos(nomeDigitado)
  if (nome === '') return { ok: false, erro: 'Dê um nome para a categoria.' }
  if (nome.length > MAX_NOME_CATEGORIA) {
    return { ok: false, erro: `Use no máximo ${MAX_NOME_CATEGORIA} letras.` }
  }

  const alvo = normalizarTexto(nome)
  const outras = existentes.filter((c) => !c.arquivada && c.id !== idIgnorado)
  const todosOsNomes = [...Object.values(TIPOS_CONTA).map((t) => t.label), ...outras.map((c) => c.nome)]
  const repetido = todosOsNomes.find((n) => normalizarTexto(n) === alvo)
  if (repetido) return { ok: false, erro: `Já existe a categoria "${repetido}". Escolha ela na lista.` }

  return { ok: true, nome }
}

export interface OpcaoCategoria {
  /** Valor guardado no formulário: o tipo padrão ('luz') ou o id da categoria da família. */
  chave: string
  label: string
  /** Qual ícone usar. */
  tipo: TipoDaConta
}

/**
 * O que aparece na grade de escolha, nesta ordem:
 * tipos padrão não escondidos → categorias da família não arquivadas → "Outros" (sempre).
 */
export function opcoesDeCategoria(categorias: CategoriaPersonalizada[], tiposOcultos: TipoConta[]): OpcaoCategoria[] {
  const ocultos = new Set(tiposOcultos)
  return [
    ...LISTA_TIPOS.filter((t) => !ocultos.has(t)).map((t) => ({ chave: t, label: TIPOS_CONTA[t].label, tipo: t })),
    ...categorias
      .filter((c) => !c.arquivada)
      .map((c) => ({ chave: c.id, label: c.nome, tipo: 'personalizada' as const })),
    { chave: 'outros', label: TIPOS_CONTA.outros.label, tipo: 'outros' },
  ]
}

/**
 * Sugestões de descrição para "Outros", a partir das já usadas.
 * - `historico` vem do mais recente para o mais antigo; repetidas aparecem uma vez só.
 * - Filtra pelo que foi digitado (sem acento nem maiúscula: "acad" acha "Academia").
 * - Esconde a sugestão idêntica ao que já está escrito, porque ela não ajudaria em nada.
 */
export function sugerirDescricoes(digitado: string, historico: string[], limite = 5): string[] {
  const busca = normalizarTexto(digitado)
  const vistas = new Set<string>()
  const sugestoes: string[] = []

  for (const descricao of historico) {
    const chave = normalizarTexto(descricao)
    if (chave === '' || vistas.has(chave)) continue
    vistas.add(chave)
    if (chave === busca || !chave.includes(busca)) continue
    sugestoes.push(limparEspacos(descricao))
    if (sugestoes.length === limite) break
  }
  return sugestoes
}
