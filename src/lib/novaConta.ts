import type { CategoriaPersonalizada, DataISO, NovaConta, StatusConta } from '../types'
import { mesDaData } from './mes'
import { centavosParaReais, lerNumeroBR } from './moeda'
import { limparEspacos } from './texto'
import { ehTipoPadrao, unidadeDoTipo } from './tiposConta'

/** Estado do formulário como a tela guarda (texto/centavos), antes de virar uma Conta. */
export interface FormNovaConta {
  /** Chave do chip escolhido: um tipo padrão ('luz') ou o id de uma categoria da família. */
  categoria: string | undefined
  valorCentavos: number | null
  vencimento: DataISO | ''
  responsavelId: string
  recorrente: boolean
  /** Texto livre ("260", "12,5"); só é considerado se o tipo tiver unidade. */
  consumo: string
  /** Só é considerada quando a categoria é "outros". */
  descricao: string
}

export type ErrosNovaConta = Partial<
  Record<'categoria' | 'valor' | 'vencimento' | 'responsavelId' | 'consumo' | 'descricao', string>
>

export type ResultadoValidacao = { ok: true; dados: NovaConta } | { ok: false; erros: ErrosNovaConta }

export const MAX_DESCRICAO = 40

/**
 * Valida o formulário e, se estiver tudo certo, monta a NovaConta que vai para a API.
 * Função pura (sem React), por isso fácil de testar e de usar como referência no back-end.
 * As mensagens dizem o que fazer, não só o que está errado.
 */
export function validarNovaConta(form: FormNovaConta, categorias: CategoriaPersonalizada[]): ResultadoValidacao {
  const erros: ErrosNovaConta = {}

  const chave = form.categoria
  const padrao = chave !== undefined && ehTipoPadrao(chave)
  // Categoria arquivada não vale para conta nova (só continua existindo para o histórico).
  const personalizada =
    !padrao && chave !== undefined ? categorias.find((c) => c.id === chave && !c.arquivada) : undefined
  if (!padrao && !personalizada) erros.categoria = 'Escolha o tipo da conta.'

  if (form.valorCentavos === null || form.valorCentavos <= 0) erros.valor = 'Digite o valor da conta.'
  if (!form.vencimento) erros.vencimento = 'Informe o dia do vencimento.'
  if (!form.responsavelId) erros.responsavelId = 'Escolha quem vai pagar.'

  // "Outros" sem descrição vira um amontoado sem sentido no histórico, por isso é obrigatória.
  const ehOutros = chave === 'outros'
  const descricao = limparEspacos(form.descricao)
  if (ehOutros) {
    if (descricao === '') erros.descricao = 'Escreva o que é esta conta, por exemplo: Faxina.'
    else if (descricao.length > MAX_DESCRICAO) erros.descricao = `Use no máximo ${MAX_DESCRICAO} letras.`
  }

  // Consumo é opcional: vazio está ok. Se preenchido, tem que ser um número.
  const unidade = chave ? unidadeDoTipo(chave) : undefined
  let consumo: number | undefined
  if (unidade && form.consumo.trim() !== '') {
    const lido = lerNumeroBR(form.consumo)
    if (lido === null || lido <= 0) erros.consumo = `Use só números, por exemplo: ${unidade === 'kWh' ? '260' : '12,5'}.`
    else consumo = lido
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros }

  return {
    ok: true,
    dados: {
      tipo: padrao ? chave : 'personalizada',
      ...(personalizada ? { categoriaId: personalizada.id } : {}),
      // Campos que não pertencem ao tipo escolhido são descartados aqui. Exemplo: a pessoa
      // digitou consumo ou descrição e depois trocou de tipo; o que ficou para trás não é salvo.
      ...(ehOutros ? { descricao } : {}),
      valor: centavosParaReais(form.valorCentavos!),
      vencimento: form.vencimento as DataISO,
      // O mês de referência sai do vencimento: na grande maioria das contas é o mesmo mês,
      // e assim o cadastro não ganha mais um campo. Casos raros podem ser ajustados depois.
      competencia: mesDaData(form.vencimento),
      responsavelId: form.responsavelId,
      recorrente: form.recorrente,
      ...(unidade && consumo !== undefined ? { consumo, unidade } : {}),
    },
  }
}

/**
 * Status de uma conta recém-cadastrada (ainda não paga): atrasada se o vencimento já passou.
 * Comparar strings 'AAAA-MM-DD' funciona como comparar datas, porque o formato ISO
 * ordena do maior para o menor (ano, mês, dia), com zeros à esquerda.
 */
export function statusInicial(vencimento: DataISO, hoje: DataISO): StatusConta {
  return vencimento < hoje ? 'atrasada' : 'pendente'
}

/**
 * Data de pagamento de uma conta cadastrada já paga ("Salvar como paga").
 * Vencimento hoje ou no futuro: pagou hoje.
 * Vencimento no passado: considera paga NO vencimento. Quem cadastra uma conta antiga já
 * paga, quase sempre está só registrando o que pagou em dia. Usar "hoje" contaria um atraso
 * que não existiu, e ele apareceria em Análises.
 * Trade-off: um atraso real cadastrado assim não é contado; para esse caso, o caminho certo é
 * salvar normalmente e pagar pela tela Contas, que pergunta o valor com multa e juros.
 */
export function dataPagamentoNoCadastro(vencimento: DataISO, hoje: DataISO): DataISO {
  return vencimento < hoje ? vencimento : hoje
}
