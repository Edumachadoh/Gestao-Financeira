/*
 * PROVISÓRIO: dados em memória compartilhados pelas telas, até existir a camada de serviços
 * de verdade. As funções já têm a forma que a API terá (assíncronas, devolvendo cópias),
 * então trocar por chamadas HTTP não muda as telas. Tudo volta ao início ao recarregar a página.
 */
import { confirmarConta as confirmar, desfazerPagamento as desfazer, pagarConta as pagar } from '../../lib/contasDoMes'
import { statusInicial } from '../../lib/novaConta'
import { guardar } from '../../lib/provisao'
import type { Casa, CategoriaPersonalizada, Conta, Membro, MesISO, NovaConta, Provisao, TipoConta } from '../../types'
import { gerarHistorico, HOJE } from './historico'
import { PROVISOES_INICIAIS } from './provisoes'

export { HOJE }

const MEMBROS: Membro[] = [
  { id: 'm1', nome: 'Ana', papel: 'administrador' },
  { id: 'm2', nome: 'Carlos', papel: 'membro' },
]

let contas: Conta[] = gerarHistorico()
let categorias: CategoriaPersonalizada[] = []
let tiposOcultos: TipoConta[] = []

/** Descrições de contas "Outros" já cadastradas, da mais recente para a mais antiga. */
const descricoesOutros: string[] = ['Faxina', 'Academia', 'Mensalidade da escola', 'Seguro do carro', 'Dentista', 'Faxina']

/** Simula a latência da rede, para os estados de "carregando" aparecerem no desenvolvimento. */
function esperar(ms = 250) {
  return new Promise((r) => setTimeout(r, ms))
}

/** A tela nunca recebe a referência do "banco", como aconteceria com JSON vindo da rede. */
const copia = <T>(v: T): T => structuredClone(v)

function atualizarConta(id: string, mudar: (c: Conta) => Conta): Conta {
  const atual = contas.find((c) => c.id === id)
  if (!atual) throw new Error(`Conta ${id} não encontrada`)
  const nova = mudar(atual)
  contas = contas.map((c) => (c.id === id ? nova : c))
  return copia(nova)
}

// ---------- Membros ----------

export async function listarMembros(): Promise<{ membros: Membro[]; usuarioAtualId: string }> {
  return copia({ membros: MEMBROS, usuarioAtualId: 'm1' })
}

// ---------- Casa ----------

const casa: Casa = { id: 'casa1', nome: 'Casa da Ana', numeroPessoas: 4, membros: MEMBROS, rendaMensal: 4200 }

/** GET /casa: a renda é opcional; sem ela, a tela Análises não mostra o % comprometido. */
export async function obterCasa(): Promise<Casa> {
  return copia({ ...casa, tiposOcultos })
}

// ---------- Contas ----------

/** GET /contas?competencia=AAAA-MM */
export async function listarContasDoMes(mes: MesISO): Promise<Conta[]> {
  await esperar()
  return copia(contas.filter((c) => c.competencia === mes))
}

/** GET /contas?de=AAAA-MM&ate=AAAA-MM (inclusivo). Usado onde é preciso histórico (anomalias). */
export async function listarContasEntre(inicio: MesISO, fim: MesISO): Promise<Conta[]> {
  await esperar()
  return copia(contas.filter((c) => c.competencia >= inicio && c.competencia <= fim))
}

/** Primeiro mês com dados: limite do seletor de mês. */
export async function primeiroMesComDados(): Promise<MesISO> {
  return contas.reduce((menor, c) => (c.competencia < menor ? c.competencia : menor), contas[0]!.competencia)
}

/** POST /contas: o "servidor" define id e status. */
export async function criarConta(nova: NovaConta): Promise<Conta> {
  await esperar(500)
  const conta: Conta = { ...nova, id: crypto.randomUUID(), status: statusInicial(nova.vencimento, HOJE) }
  contas.push(conta)
  if (nova.descricao) descricoesOutros.unshift(nova.descricao)
  return copia(conta)
}

/** POST /contas/{id}/confirmar { valor } */
export async function confirmarConta(id: string, valor: number): Promise<Conta> {
  await esperar()
  return atualizarConta(id, (c) => confirmar(c, valor))
}

/** POST /contas/{id}/pagamento { valorPago? }: sem valorPago, vale o valor da fatura. */
export async function pagarConta(id: string, valorPago?: number): Promise<Conta> {
  await esperar()
  return atualizarConta(id, (c) => pagar(c, HOJE, valorPago ?? c.valor))
}

/** DELETE /contas/{id}/pagamento */
export async function desfazerPagamento(id: string): Promise<Conta> {
  await esperar()
  return atualizarConta(id, desfazer)
}

/** GET /contas/descricoes?tipo=outros: no back-end, um SELECT DISTINCT ordenado pela data. */
export async function listarDescricoesOutros(): Promise<string[]> {
  return [...descricoesOutros]
}

// ---------- Provisões ----------

let provisoes: Provisao[] = structuredClone(PROVISOES_INICIAIS)

/** GET /provisoes */
export async function listarProvisoes(): Promise<Provisao[]> {
  await esperar()
  return copia(provisoes)
}

/** POST /provisoes */
export async function criarProvisao(dados: Omit<Provisao, 'id'>): Promise<Provisao> {
  await esperar(400)
  const nova = { ...dados, id: `prov-${crypto.randomUUID()}` }
  provisoes.push(nova)
  return copia(nova)
}

/** PUT /provisoes/{id}: substitui todos os campos editáveis. */
export async function atualizarProvisao(id: string, dados: Omit<Provisao, 'id'>): Promise<Provisao> {
  await esperar(400)
  if (!provisoes.some((p) => p.id === id)) throw new Error(`Provisão ${id} não encontrada`)
  const nova = { ...dados, id }
  provisoes = provisoes.map((p) => (p.id === id ? nova : p))
  return copia(nova)
}

/** POST /provisoes/{id}/movimentos { valor }: valor negativo retira (usado pelo "Desfazer"). */
export async function guardarNaProvisao(id: string, valor: number): Promise<Provisao> {
  await esperar()
  const atual = provisoes.find((p) => p.id === id)
  if (!atual) throw new Error(`Provisão ${id} não encontrada`)
  const nova = guardar(atual, valor)
  provisoes = provisoes.map((p) => (p.id === id ? nova : p))
  return copia(nova)
}

// ---------- Categorias ----------

/** Inclui as arquivadas: as telas precisam delas para mostrar o nome em contas antigas. */
export async function listarCategorias(): Promise<CategoriaPersonalizada[]> {
  return copia(categorias)
}

export async function criarCategoria(nome: string, recorrentePadrao: boolean): Promise<CategoriaPersonalizada> {
  await esperar(300)
  const nova = { id: `cat-${crypto.randomUUID()}`, nome, recorrentePadrao }
  categorias.push(nova)
  return copia(nova)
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
