import type { CategoriaPersonalizada, Conta, DataISO, Membro, PreferenciasAvisos, StatusConta } from '../types'
import { statusAtual } from './contasDoMes'
import { formatarData } from './formatacao'
import { nomeDoMes } from './mes'
import { nomeDaConta } from './tiposConta'

/** O que o serviço devolve em "Baixar meus dados" (direito de acesso, LGPD art. 18). */
export interface MeusDados {
  geradoEm: DataISO
  pessoa: Membro
  casa: { nome: string; pessoasUsandoOApp: number }
  avisos: PreferenciasAvisos
  /** Só as contas em que a pessoa é responsável: as dos outros são dados deles. */
  contas: Conta[]
  categorias: CategoriaPersonalizada[]
}

export interface LinhaConta {
  mes: string
  conta: string
  vencimento: string
  /** Número (não texto): na planilha a pessoa consegue somar e filtrar. */
  valor: number
  situacao: string
  pagoEm: string
  valorPago: number | null
}

export interface Relatorio {
  titulo: string
  geradoEm: string
  /** Pares rótulo → valor, na ordem em que aparecem. */
  pessoais: [string, string][]
  contas: LinhaConta[]
}

const SITUACAO: Record<StatusConta, string> = {
  paga: 'Paga',
  pendente: 'Pendente',
  atrasada: 'Atrasada',
  a_confirmar: 'A confirmar',
}

const simNao = (v: boolean) => (v ? 'Ligado' : 'Desligado')

/**
 * Monta o conteúdo do arquivo, igual para PDF e Excel. Separado dos "escritores" de arquivo
 * para ser testável sem gerar PDF, e para os dois formatos nunca divergirem.
 * Tudo em português e sem ids internos: o arquivo é para a pessoa ler, não para o sistema.
 */
export function montarRelatorio(d: MeusDados): Relatorio {
  const contas = [...d.contas]
    // Mais recentes primeiro: é o que a pessoa costuma procurar.
    .sort((a, b) => b.vencimento.localeCompare(a.vencimento))
    .map((c) => ({
      mes: nomeDoMes(c.competencia),
      conta: nomeDaConta(c, d.categorias),
      vencimento: formatarData(c.vencimento),
      valor: c.valor,
      situacao: SITUACAO[statusAtual(c, d.geradoEm)],
      pagoEm: c.dataPagamento ? formatarData(c.dataPagamento) : '',
      valorPago: c.valorPago ?? null,
    }))

  return {
    titulo: 'Meus dados no Contas da Casa',
    geradoEm: formatarData(d.geradoEm),
    pessoais: [
      ['Nome', d.pessoa.nome],
      ['E-mail', d.pessoa.email],
      ['Papel na casa', d.pessoa.papel === 'administrador' ? 'Administrador' : 'Membro'],
      ['Casa', d.casa.nome],
      ['Pessoas usando o app', String(d.casa.pessoasUsandoOApp)],
      ['Aviso 3 dias antes do vencimento', simNao(d.avisos.antesDoVencimento)],
      ['Aviso de conta fora do padrão', simNao(d.avisos.foraDoPadrao)],
      ['Contas no seu nome', String(contas.length)],
    ],
    contas,
  }
}

/** Nome do arquivo com a data: baixar duas vezes não sobrescreve a cópia anterior. */
export function nomeDoArquivo(geradoEm: DataISO, extensao: 'pdf' | 'xlsx'): string {
  return `meus-dados-contas-da-casa-${geradoEm}.${extensao}`
}
