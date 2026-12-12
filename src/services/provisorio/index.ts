/*
 * PROVISÓRIO: dados em memória compartilhados pelas telas, até existir a camada de serviços
 * de verdade. As funções já têm a forma que a API terá (assíncronas, devolvendo cópias),
 * então trocar por chamadas HTTP não muda as telas. Tudo volta ao início ao recarregar a página.
 */
import { confirmarConta as confirmar, desfazerPagamento as desfazer, pagarConta as pagar } from '../../lib/contasDoMes'
import { dataPagamentoNoCadastro, statusInicial } from '../../lib/novaConta'
import { pessoasUsandoOApp, validarConvite, type DadosCasa, type DadosConvite } from '../../lib/casa'
import { ehAdministrador, podeExcluirConta, podeRemover, responsavelDaNovaConta } from '../../lib/permissoes'
import type { MeusDados } from '../../lib/relatorioDados'
import { guardar } from '../../lib/provisao'
import type {
  Casa,
  CategoriaPersonalizada,
  Conta,
  Membro,
  MesISO,
  NovaConta,
  PreferenciasAvisos,
  Provisao,
  TipoConta,
} from '../../types'
import { gerarHistorico, HOJE } from './historico'
import { PROVISOES_INICIAIS } from './provisoes'

export { HOJE }

let membros: Membro[] = [
  { id: 'm1', nome: 'Ana', papel: 'administrador', email: 'ana@exemplo.com' },
  { id: 'm2', nome: 'Carlos', papel: 'membro', email: 'carlos@exemplo.com' },
]
/** Quem está "logado". No back-end vem do token JWT; aqui dá para trocar (ver simularUsuario). */
let usuarioAtualId = 'm1'
const usuarioAtual = () => membros.find((m) => m.id === usuarioAtualId)!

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
  return copia({ membros, usuarioAtualId })
}

/** Só existe no protótipo: troca quem está "logado" para testar administrador × membro. */
export async function simularUsuario(id: string): Promise<void> {
  if (membros.some((m) => m.id === id && !m.convitePendente && !m.removido)) usuarioAtualId = id
}

/**
 * POST /casa/convites: a pessoa aparece como "convite pendente" até aceitar pelo e-mail.
 * Se o e-mail é de alguém que saiu, reativa a MESMA pessoa (mesmo id): as contas antigas
 * dela voltam a aparecer sem o "(saiu)", em vez de existirem dois "Carlos" diferentes.
 */
export async function convidarPessoa(dados: DadosConvite): Promise<Membro> {
  await esperar(400)
  if (!ehAdministrador(usuarioAtual())) throw new Error('Só administradores convidam pessoas.')
  const r = validarConvite(dados, membros) // o servidor valida de novo: nunca confia só na tela
  if (!r.ok) throw new Error(r.erros.email ?? r.erros.nome)
  const antiga = membros.find((m) => m.removido && m.email === r.dados.email)
  const pessoa: Membro = { id: antiga?.id ?? `m-${crypto.randomUUID()}`, ...r.dados, convitePendente: true }
  membros = antiga ? membros.map((m) => (m.id === antiga.id ? pessoa : m)) : [...membros, pessoa]
  return copia(pessoa)
}

/**
 * DELETE /casa/membros/{id}: marca como removida (não apaga). As contas continuam com o
 * mesmo responsavelId, e as telas mostram "Nome (saiu)". No back-end: também derrubar as
 * sessões dela, para perder o acesso na hora.
 */
export async function removerPessoa(id: string): Promise<void> {
  await esperar(300)
  const alvo = membros.find((m) => m.id === id)
  if (!alvo || !podeRemover(usuarioAtual(), alvo)) throw new Error('Você não pode remover esta pessoa.')
  membros = membros.map((m) => (m.id === id ? { ...m, removido: true } : m))
}

/** Usado pelo "Desfazer" logo depois de remover. */
export async function restaurarPessoa(id: string): Promise<void> {
  await esperar()
  if (!ehAdministrador(usuarioAtual())) throw new Error('Só administradores fazem isso.')
  membros = membros.map((m) => (m.id === id ? { ...m, removido: false } : m))
}

/** DELETE /casa/convites/{id}: usado pelo "Desfazer" e para cancelar um convite. */
export async function cancelarConvite(id: string): Promise<void> {
  await esperar()
  if (!ehAdministrador(usuarioAtual())) throw new Error('Só administradores cancelam convites.')
  membros = membros.filter((m) => !(m.id === id && m.convitePendente))
}

// ---------- Casa ----------

let casa: Omit<Casa, 'membros' | 'tiposOcultos'> = {
  id: 'casa1',
  nome: 'Casa da Ana',
  rendaMensal: 4200,
}

/** GET /casa: a renda é opcional; sem ela, a tela Análises não mostra o % comprometido. */
export async function obterCasa(): Promise<Casa> {
  return copia({ ...casa, membros, tiposOcultos })
}

/** PUT /casa: só administrador. */
export async function salvarCasa(dados: DadosCasa): Promise<Casa> {
  await esperar(400)
  if (!ehAdministrador(usuarioAtual())) throw new Error('Só administradores mudam os dados da casa.')
  // Substitui (não mescla): renda apagada na tela tem que sumir daqui também.
  casa = { id: casa.id, ...dados }
  return obterCasa()
}

// ---------- Preferências de avisos (por pessoa) ----------

const preferencias = new Map<string, PreferenciasAvisos>()
const PREFERENCIAS_PADRAO: PreferenciasAvisos = { antesDoVencimento: true, foraDoPadrao: true }

/** GET /eu/avisos */
export async function obterPreferencias(): Promise<PreferenciasAvisos> {
  return copia(preferencias.get(usuarioAtualId) ?? PREFERENCIAS_PADRAO)
}

/** PUT /eu/avisos */
export async function salvarPreferencias(p: PreferenciasAvisos): Promise<void> {
  await esperar(200)
  preferencias.set(usuarioAtualId, { ...p })
}

// ---------- LGPD ----------

/**
 * GET /eu/dados: tudo o que o app guarda sobre a pessoa (direito de acesso, art. 18 da LGPD).
 * Inclui as contas em que ela é responsável; as dos outros membros são dados deles.
 */
export async function exportarMeusDados(): Promise<MeusDados> {
  await esperar(400)
  const eu = usuarioAtual()
  return copia({
    geradoEm: HOJE,
    pessoa: eu,
    casa: { nome: casa.nome, pessoasUsandoOApp: pessoasUsandoOApp(membros) },
    avisos: preferencias.get(eu.id) ?? PREFERENCIAS_PADRAO,
    contas: contas.filter((c) => c.responsavelId === eu.id),
    categorias,
  })
}

/**
 * DELETE /eu. No protótipo só confere a regra e "finge" que excluiu (recarregar a página
 * volta tudo). No back-end: apagar ou anonimizar os dados pessoais e encerrar as sessões.
 */
export async function excluirMinhaConta(): Promise<void> {
  await esperar(500)
  const r = podeExcluirConta(usuarioAtual(), membros)
  if (!r.ok) throw new Error(r.motivo)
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

/** GET /contas/{id}: null se não existe (link antigo, conta de outra casa). */
export async function obterConta(id: string): Promise<Conta | null> {
  await esperar()
  const conta = contas.find((c) => c.id === id)
  return conta ? copia(conta) : null
}

/** Primeiro mês com dados: limite do seletor de mês. */
export async function primeiroMesComDados(): Promise<MesISO> {
  return contas.reduce((menor, c) => (c.competencia < menor ? c.competencia : menor), contas[0]!.competencia)
}

/**
 * POST /contas: o "servidor" define id e status.
 * `jaPaga`: cria e marca como paga na mesma chamada. Uma chamada só (e não criar + pagar)
 * para não sobrar uma conta criada e não paga se a internet cair no meio.
 */
export async function criarConta(nova: NovaConta, { jaPaga = false } = {}): Promise<Conta> {
  await esperar(500)
  const criada: Conta = {
    ...nova,
    // A regra de "em nome de quem" vale aqui também, como valerá na API: um membro comum
    // que mande outro responsavelId (ex.: editando a requisição) tem a conta no próprio nome.
    responsavelId: responsavelDaNovaConta(usuarioAtual(), nova.responsavelId, membros),
    id: crypto.randomUUID(),
    status: statusInicial(nova.vencimento, HOJE),
  }
  const conta = jaPaga ? pagar(criada, dataPagamentoNoCadastro(nova.vencimento, HOJE)) : criada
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
