import { useEffect, useState, type SubmitEvent } from 'react'
import { FileSpreadsheet, FileText, Plus, Trash2, UserMinus, X } from 'lucide-react'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import {
  Aviso,
  Badge,
  Button,
  Card,
  IconButton,
  Input,
  MoneyInput,
  Select,
  Switch,
  type AvisoInfo,
} from '../../components/ui'
import { MAX_NOME_CASA, membrosAtivos, pessoasUsandoOApp, validarCasa, type FormCasa } from '../../lib/casa'
import { formatarMoeda } from '../../lib/formatacao'
import { ehAdministrador, podeExcluirConta, podeRemover } from '../../lib/permissoes'
import { montarRelatorio, nomeDoArquivo } from '../../lib/relatorioDados'
import {
  cancelarConvite,
  exportarMeusDados,
  listarMembros,
  obterCasa,
  obterPreferencias,
  restaurarPessoa,
  salvarCasa,
  salvarPreferencias,
  simularUsuario,
} from '../../services/provisorio'
import { baixarArquivo } from '../../services/exportar/baixar'
import type { Casa, Membro, PreferenciasAvisos } from '../../types'
import { ConvidarDialog } from './ConvidarDialog'
import { ExcluirContaDialog } from './ExcluirContaDialog'
import { RemoverPessoaDialog } from './RemoverPessoaDialog'

const formDaCasa = (c: Casa): FormCasa => ({
  nome: c.nome,
  rendaCentavos: c.rendaMensal ? Math.round(c.rendaMensal * 100) : null,
})

type Formato = 'pdf' | 'xlsx'

/**
 * Configurações. Quem administra muda os dados da casa, convida e remove pessoas; todo mundo
 * escolhe os próprios avisos e cuida dos próprios dados (LGPD).
 * Para o membro comum, os dados da casa aparecem só para leitura, com o motivo escrito:
 * esconder tudo deixaria a pessoa sem saber o nome da casa ou quem faz parte dela.
 */
export default function Configuracoes() {
  const [casa, setCasa] = useState<Casa | null>(null)
  const [membros, setMembros] = useState<Membro[]>([])
  const [usuarioId, setUsuarioId] = useState('')
  const [prefs, setPrefs] = useState<PreferenciasAvisos | null>(null)
  const [aviso, setAviso] = useState<AvisoInfo | null>(null)
  const [janela, setJanela] = useState<'convidar' | 'excluir' | null>(null)
  const [removendo, setRemovendo] = useState<Membro | null>(null)
  const [baixando, setBaixando] = useState<Formato | null>(null)
  /** Muda ao simular outro usuário: recarrega tudo como se fosse outro login. */
  const [sessao, setSessao] = useState(0)

  useEffect(() => {
    let ativo = true
    Promise.all([obterCasa(), listarMembros(), obterPreferencias()]).then(([c, m, p]) => {
      if (!ativo) return
      setCasa(c)
      setMembros(m.membros)
      setUsuarioId(m.usuarioAtualId)
      setPrefs(p)
    })
    return () => {
      ativo = false
    }
  }, [sessao])

  const usuario = membros.find((m) => m.id === usuarioId)
  const admin = ehAdministrador(usuario)
  const exclusao = usuario ? podeExcluirConta(usuario, membros) : { ok: true as const }
  // Quem saiu não aparece na lista, mas continua em `membros`: as contas antigas precisam do nome.
  const ativos = membrosAtivos(membros)
  const pessoas = pessoasUsandoOApp(membros)

  async function mudarAviso(parcial: Partial<PreferenciasAvisos>) {
    if (!prefs) return
    const anterior = prefs
    const novo = { ...prefs, ...parcial }
    // Otimista: o interruptor muda na hora; se o servidor falhar, volta e avisa.
    setPrefs(novo)
    try {
      await salvarPreferencias(novo)
    } catch {
      setPrefs(anterior)
      setAviso({ texto: 'Não foi possível salvar o aviso. Tente de novo.' })
    }
  }

  async function baixar(formato: Formato) {
    setBaixando(formato)
    try {
      const dados = await exportarMeusDados()
      const relatorio = montarRelatorio(dados)
      const arquivo = nomeDoArquivo(dados.geradoEm, formato)
      // Import dinâmico: as bibliotecas de PDF e planilha (centenas de KB) só são baixadas
      // por quem toca no botão, e não pesam na abertura do app.
      const blob =
        formato === 'pdf'
          ? (await import('../../services/exportar/pdf')).gerarPdf(relatorio)
          : await (await import('../../services/exportar/xlsx')).gerarXlsx(relatorio)
      baixarArquivo(blob, arquivo)
      setAviso({ texto: formato === 'pdf' ? 'PDF com seus dados baixado.' : 'Planilha com seus dados baixada.' })
    } catch {
      setAviso({ texto: 'Não foi possível gerar o arquivo. Tente de novo.' })
    } finally {
      setBaixando(null)
    }
  }

  async function desfazerConvite(pessoa: Membro) {
    try {
      await cancelarConvite(pessoa.id)
      setMembros((lista) => lista.filter((m) => m.id !== pessoa.id))
      setAviso({ texto: `Convite para ${pessoa.nome} cancelado.` })
    } catch {
      setAviso({ texto: 'Não foi possível cancelar o convite. Tente de novo.' })
    }
  }

  const marcarRemovido = (id: string, removido: boolean) =>
    setMembros((lista) => lista.map((m) => (m.id === id ? { ...m, removido } : m)))

  function aoRemover(pessoa: Membro) {
    marcarRemovido(pessoa.id, true)
    setAviso({
      texto: `${pessoa.nome} saiu da casa.`,
      onDesfazer: async () => {
        setAviso(null)
        try {
          await restaurarPessoa(pessoa.id)
          marcarRemovido(pessoa.id, false)
        } catch {
          setAviso({ texto: 'Não foi possível desfazer. Tente de novo.' })
        }
      },
    })
  }

  return (
    <>
      <TopBar title="Configurações" back />
      <PageContent>
        {!casa || !prefs || !usuario ? (
          <p role="status" className="py-8 text-center text-texto-sec">
            Carregando…
          </p>
        ) : (
          <>
            <Card as="section" aria-labelledby="sec-casa" className="flex flex-col gap-4">
              <h2 id="sec-casa" className="text-lg font-semibold">
                Sua casa
              </h2>
              {admin ? (
                // key: ao simular outro usuário o formulário renasce com os dados salvos.
                <FormularioCasa
                  key={sessao}
                  casa={casa}
                  onSalva={(c) => {
                    setCasa(c)
                    setAviso({ texto: 'Dados da casa salvos.' })
                  }}
                />
              ) : (
                <DadosCasaLeitura casa={casa} />
              )}
            </Card>

            <Card as="section" aria-labelledby="sec-pessoas" className="flex flex-col gap-3">
              <div>
                <h2 id="sec-pessoas" className="text-lg font-semibold">
                  Pessoas da casa
                </h2>
                {/* Calculado: quem aceitou o convite e entrou no app. Ninguém precisa atualizar à mão. */}
                <p className="text-sm text-texto-sec">
                  {pessoas === 1 ? '1 pessoa usando o app' : `${pessoas} pessoas usando o app`}
                </p>
              </div>
              <ul className="-my-1 divide-y divide-borda">
                {ativos.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 py-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primaria-suave font-display font-bold text-primaria"
                    >
                      {m.nome.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">
                        {m.nome}
                        {m.id === usuarioId && <span className="font-normal text-texto-sec"> (você)</span>}
                      </span>
                      <span className="truncate text-sm text-texto-sec">{m.email}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        <Badge tone={m.papel === 'administrador' ? 'sucesso' : 'neutro'}>
                          {m.papel === 'administrador' ? 'Administrador' : 'Membro'}
                        </Badge>
                        {m.convitePendente && <Badge tone="alerta">Convite enviado</Badge>}
                      </span>
                    </span>
                    {admin && m.convitePendente && (
                      <IconButton
                        label={`Cancelar convite de ${m.nome}`}
                        icon={<X className="size-5" />}
                        onClick={() => desfazerConvite(m)}
                      />
                    )}
                    {podeRemover(usuario, m) && (
                      <IconButton
                        label={`Remover ${m.nome} da casa`}
                        icon={<UserMinus className="size-5" />}
                        onClick={() => setRemovendo(m)}
                        aria-haspopup="dialog"
                      />
                    )}
                  </li>
                ))}
              </ul>
              {admin ? (
                <Button
                  variant="secundario"
                  fullWidth
                  icon={<Plus className="size-5" />}
                  onClick={() => setJanela('convidar')}
                  aria-haspopup="dialog"
                >
                  Convidar pessoa
                </Button>
              ) : (
                <p className="text-sm text-texto-sec">Só quem administra a casa pode convidar ou remover pessoas.</p>
              )}
            </Card>

            <Card as="section" aria-labelledby="sec-avisos" className="flex flex-col gap-1">
              <h2 id="sec-avisos" className="text-lg font-semibold">
                Avisos
              </h2>
              <p className="mb-1 text-sm text-texto-sec">Valem só para você. Cada pessoa escolhe os seus.</p>
              <Switch
                label="3 dias antes do vencimento"
                descricao="Lembra das contas que estão no seu nome."
                checked={prefs.antesDoVencimento}
                onChange={(antesDoVencimento) => mudarAviso({ antesDoVencimento })}
              />
              <Switch
                label="Conta fora do padrão"
                descricao="Avisa no Início quando uma conta vem bem acima do normal."
                checked={prefs.foraDoPadrao}
                onChange={(foraDoPadrao) => mudarAviso({ foraDoPadrao })}
              />
            </Card>

            <Card as="section" aria-labelledby="sec-dados" className="flex flex-col gap-3">
              <div>
                <h2 id="sec-dados" className="text-lg font-semibold">
                  Seus dados
                </h2>
                <p className="text-sm text-texto-sec">
                  Pela LGPD, você pode ter uma cópia de tudo o que o app guarda sobre você, ou pedir para apagar.
                </p>
              </div>
              {/* Dois formatos para dois usos: PDF para ler e imprimir; planilha para somar e filtrar. */}
              <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                <Button
                  variant="secundario"
                  icon={<FileText className="size-5" />}
                  onClick={() => baixar('pdf')}
                  disabled={baixando !== null}
                  aria-busy={baixando === 'pdf' || undefined}
                >
                  {baixando === 'pdf' ? 'Preparando…' : 'Baixar PDF'}
                </Button>
                <Button
                  variant="secundario"
                  icon={<FileSpreadsheet className="size-5" />}
                  onClick={() => baixar('xlsx')}
                  disabled={baixando !== null}
                  aria-busy={baixando === 'xlsx' || undefined}
                >
                  {baixando === 'xlsx' ? 'Preparando…' : 'Baixar planilha'}
                </Button>
              </div>
              <p className="-mt-1 text-xs text-texto-sec">A planilha abre no Excel e no Google Planilhas.</p>
              <Button
                variant="perigo"
                fullWidth
                icon={<Trash2 className="size-5" />}
                onClick={() => setJanela('excluir')}
                aria-haspopup="dialog"
              >
                Excluir minha conta
              </Button>
            </Card>

            {/* Some do build de produção: serve só para testar os dois papéis antes de existir login. */}
            {import.meta.env.DEV && (
              <Card as="section" aria-labelledby="sec-dev" className="flex flex-col gap-2 border-dashed">
                <h2 id="sec-dev" className="text-sm font-semibold text-texto-sec">
                  Só no desenvolvimento
                </h2>
                <Select
                  label="Usar o app como"
                  value={usuarioId}
                  onChange={async (e) => {
                    await simularUsuario(e.target.value)
                    setSessao((n) => n + 1)
                  }}
                  options={ativos
                    .filter((m) => !m.convitePendente)
                    .map((m) => ({ value: m.id, label: `${m.nome} (${m.papel})` }))}
                />
              </Card>
            )}
          </>
        )}

        <ConvidarDialog
          open={janela === 'convidar'}
          onClose={() => setJanela(null)}
          membros={membros}
          onConvidada={(pessoa) => {
            // Pode ser alguém que saiu e voltou (mesmo id): substitui em vez de duplicar.
            setMembros((lista) => [...lista.filter((m) => m.id !== pessoa.id), pessoa])
            setAviso({ texto: `Convite enviado para ${pessoa.email}.`, onDesfazer: () => desfazerConvite(pessoa) })
          }}
        />
        <RemoverPessoaDialog pessoa={removendo} onClose={() => setRemovendo(null)} onRemovida={aoRemover} />
        <ExcluirContaDialog
          open={janela === 'excluir'}
          onClose={() => setJanela(null)}
          bloqueio={exclusao.ok ? null : exclusao.motivo}
        />
      </PageContent>
      <Aviso aviso={aviso} onFechar={() => setAviso(null)} />
    </>
  )
}

function FormularioCasa({ casa, onSalva }: { casa: Casa; onSalva: (c: Casa) => void }) {
  const [form, setForm] = useState<FormCasa>(() => formDaCasa(casa))
  const [tentou, setTentou] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const validacao = validarCasa(form)
  const erros = tentou && !validacao.ok ? validacao.erros : {}
  // O botão só acende quando algo mudou: deixa claro que há o que salvar.
  const original = formDaCasa(casa)
  const mudou = form.nome !== original.nome || form.rendaCentavos !== original.rendaCentavos

  async function salvar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (salvando) return
    setTentou(true)
    if (!validacao.ok) return
    setSalvando(true)
    setErro(null)
    try {
      const salva = await salvarCasa(validacao.dados)
      setForm(formDaCasa(salva))
      setTentou(false)
      onSalva(salva)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={salvar} noValidate className="flex flex-col gap-4">
      <Input
        label="Nome da casa"
        autoComplete="off"
        maxLength={MAX_NOME_CASA}
        value={form.nome}
        onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
        error={erros.nome}
      />
      <MoneyInput
        label="Renda mensal da casa (opcional)"
        hint="Serve só para mostrar, em Análises, quanto da renda vai para as contas. Pode deixar em branco."
        centavos={form.rendaCentavos}
        onChange={(rendaCentavos) => setForm((f) => ({ ...f, rendaCentavos }))}
      />
      {erro && (
        <p role="alert" className="text-sm font-medium text-atraso">
          {erro}
        </p>
      )}
      <Button type="submit" disabled={!mudou || salvando} aria-busy={salvando || undefined}>
        {salvando ? 'Salvando…' : 'Salvar dados da casa'}
      </Button>
    </form>
  )
}

function DadosCasaLeitura({ casa }: { casa: Casa }) {
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="text-texto-sec">Nome</dt>
        <dd className="font-medium">{casa.nome}</dd>
        <dt className="text-texto-sec">Renda</dt>
        <dd className="valor font-medium">{casa.rendaMensal ? formatarMoeda(casa.rendaMensal) : 'Não informada'}</dd>
      </dl>
      <p className="text-sm text-texto-sec">Só quem administra a casa pode mudar estes dados.</p>
    </>
  )
}
