/*
 * PROVISÓRIO: só para a tela funcionar isolada. Quando a camada de serviços existir,
 * este arquivo sai e a tela passa a usar a api (mesmas assinaturas, com Promises).
 * Tudo fica em memória: some ao recarregar a página.
 */
import { statusInicial } from '../../lib/novaConta'
import type { CategoriaPersonalizada, Conta, Membro, NovaConta, TipoConta } from '../../types'

export const HOJE = '2026-12-02'

const MEMBROS: Membro[] = [
  { id: 'm1', nome: 'Ana', papel: 'administrador' },
  { id: 'm2', nome: 'Carlos', papel: 'membro' },
]

let categorias: CategoriaPersonalizada[] = []
let tiposOcultos: TipoConta[] = []

/** Descrições de contas "Outros" já cadastradas, da mais recente para a mais antiga. */
const descricoesOutros: string[] = ['Faxina', 'Academia', 'Mensalidade da escola', 'Seguro do carro', 'Dentista', 'Faxina']

function esperar(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

export async function listarMembros(): Promise<{ membros: Membro[]; usuarioAtualId: string }> {
  return { membros: MEMBROS, usuarioAtualId: 'm1' }
}

/** Inclui as arquivadas: a tela precisa delas para mostrar o nome em contas antigas. */
export async function listarCategorias(): Promise<CategoriaPersonalizada[]> {
  return structuredClone(categorias)
}

/** GET /contas/descricoes?tipo=outros: no back-end, um SELECT DISTINCT ordenado pela data. */
export async function listarDescricoesOutros(): Promise<string[]> {
  return [...descricoesOutros]
}

export async function criarCategoria(nome: string, recorrentePadrao: boolean): Promise<CategoriaPersonalizada> {
  await esperar(300)
  const nova = { id: `cat-${crypto.randomUUID()}`, nome, recorrentePadrao }
  categorias.push(nova)
  return { ...nova }
}

/** PATCH /categorias/{id} */
export async function renomearCategoria(id: string, nome: string): Promise<void> {
  await esperar(300)
  categorias = categorias.map((c) => (c.id === id ? { ...c, nome } : c))
}

/** DELETE /categorias/{id}: no servidor vira "arquivada = true" (ver o tipo CategoriaPersonalizada). */
export async function excluirCategoria(id: string): Promise<void> {
  await esperar(300)
  categorias = categorias.map((c) => (c.id === id ? { ...c, arquivada: true } : c))
}

export async function listarTiposOcultos(): Promise<TipoConta[]> {
  return [...tiposOcultos]
}

/** PUT /casa/tipos-ocultos */
export async function salvarTiposOcultos(lista: TipoConta[]): Promise<void> {
  tiposOcultos = [...lista]
}

/** Simula o POST: espera meio segundo e devolve a conta com id e status definidos "pelo servidor". */
export async function criarConta(nova: NovaConta): Promise<Conta> {
  await esperar(500)
  if (nova.descricao) descricoesOutros.unshift(nova.descricao)
  return { ...nova, id: crypto.randomUUID(), status: statusInicial(nova.vencimento, HOJE) }
}
