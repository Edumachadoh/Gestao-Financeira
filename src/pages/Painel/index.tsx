import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, ClipboardCheck, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { AlertasAnomalia } from '../../components/contas/AlertasAnomalia'
import { ContaItem } from '../../components/contas/ContaItem'
import { ResumoMesCard } from '../../components/contas/ResumoMesCard'
import { PageContent } from '../../components/layout/PageContent'
import { buttonClasses } from '../../components/ui'
import { usePageTitle } from '../../hooks/usePageTitle'
import { detectarAnomalias, JANELA_MESES } from '../../lib/anomalia'
import { nomeDoResponsavel } from '../../lib/casa'
import { resumirMes } from '../../lib/contasDoMes'
import { mesDaData, nomeDoMes, somarMeses } from '../../lib/mes'
import { saudacao } from '../../lib/saudacao'
import { nomeDaConta } from '../../lib/tiposConta'
import { HOJE, listarCategorias, listarContasEntre, listarMembros, obterPreferencias } from '../../services/provisorio'
import type { CategoriaPersonalizada, Conta, Membro } from '../../types'

const MES = mesDaData(HOJE)
/** Quantos vencimentos o Início mostra. O resto fica na tela Contas. */
const MAX_PROXIMOS = 5

/**
 * Início: um retrato do mês para responder "como estamos?" em poucos segundos.
 * Ordem pensada por urgência: total e progresso → o que está estranho (alerta) →
 * o que precisa de uma ação minha (confirmar) → o que vence em seguida.
 */
export default function Painel() {
  usePageTitle('Início')
  const [contas, setContas] = useState<Conta[] | null>(null)
  const [membros, setMembros] = useState<Membro[]>([])
  const [usuarioId, setUsuarioId] = useState('')
  const [categorias, setCategorias] = useState<CategoriaPersonalizada[]>([])
  /** Preferência da pessoa em Configurações › Avisos. */
  const [mostrarAnomalias, setMostrarAnomalias] = useState(true)

  useEffect(() => {
    let ativo = true
    // O mês atual + os 6 anteriores: o histórico é necessário para detectar anomalias.
    Promise.all([
      listarContasEntre(somarMeses(MES, -JANELA_MESES), MES),
      listarMembros(),
      listarCategorias(),
      obterPreferencias(),
    ]).then(([lista, m, cats, prefs]) => {
      if (!ativo) return
      setContas(lista)
      setMembros(m.membros)
      setUsuarioId(m.usuarioAtualId)
      setCategorias(cats)
      setMostrarAnomalias(prefs.foraDoPadrao)
    })
    return () => {
      ativo = false
    }
  }, [])

  const resumo = useMemo(() => (contas ? resumirMes(contas, MES, HOJE) : null), [contas])
  const anomalias = useMemo(() => (contas ? detectarAnomalias(contas, MES) : []), [contas])
  // Próximos vencimentos: o que ainda não foi pago, atrasadas primeiro (resumirMes já ordena).
  const proximos = useMemo(() => {
    if (!resumo) return []
    const porData = (a: Conta, b: Conta) => a.vencimento.localeCompare(b.vencimento)
    const atrasadas = resumo.pendentes.filter((c) => c.status === 'atrasada')
    const resto = [...resumo.pendentes.filter((c) => c.status !== 'atrasada'), ...resumo.paraConfirmar].sort(porData)
    return [...atrasadas, ...resto]
  }, [resumo])

  const nomeDe = (c: Conta) => nomeDaConta(c, categorias)
  const responsavelDe = (c: Conta) => nomeDoResponsavel(c.responsavelId, membros)
  const primeiroNome = membros.find((m) => m.id === usuarioId)?.nome
  // A hora vem do relógio real (só muda a saudação); o "hoje" dos dados é o fixo do mock.
  const ola = saudacao(new Date().getHours())

  return (
    <>
      <header className="pt-safe">
        <div className="mx-auto flex max-w-xl items-start justify-between gap-2 px-safe pt-4">
          <div>
            <h1 className="text-2xl font-bold">{primeiroNome ? `${ola}, ${primeiroNome}` : ola}</h1>
            <p className="text-texto-sec">{nomeDoMes(MES)}</p>
          </div>
          {/* A engrenagem navega para outra tela: é um link (não um botão), com nome acessível. */}
          <Link
            to="/configuracoes"
            aria-label="Configurações"
            title="Configurações"
            className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-borda"
          >
            <Settings aria-hidden="true" className="size-6" />
          </Link>
        </div>
      </header>

      <PageContent className="pt-4">
        {!resumo ? (
          <p role="status" className="py-8 text-center text-texto-sec">
            Carregando o mês…
          </p>
        ) : (
          <>
            <ResumoMesCard
              nomeMes={nomeDoMes(MES).split(' ')[0]!.toLowerCase()}
              totalPrevisto={resumo.totalPrevisto}
              totalPago={resumo.totalPago}
              falta={resumo.falta}
            />

            {mostrarAnomalias && <AlertasAnomalia anomalias={anomalias} nomeDe={nomeDe} />}

            {resumo.paraConfirmar.length > 0 && (
              // O cartão inteiro é o link: alvo de toque grande e um único item no Tab.
              <Link
                to={`/contas?mes=${MES}`}
                className="flex items-center gap-3 rounded-card border border-borda bg-superficie p-4 transition-colors hover:border-borda-campo"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-alerta-fundo text-alerta"
                >
                  <ClipboardCheck className="size-5" />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="font-semibold">
                    {resumo.paraConfirmar.length === 1
                      ? '1 conta esperando confirmação'
                      : `${resumo.paraConfirmar.length} contas esperando confirmação`}
                  </span>
                  <span className="text-sm text-texto-sec">Confira os valores do mês</span>
                </span>
                <ChevronRight aria-hidden="true" className="size-5 text-texto-sec" />
              </Link>
            )}

            <section aria-labelledby="proximos-titulo" className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 id="proximos-titulo" className="text-lg font-semibold">
                  Próximos vencimentos
                </h2>
                <Link to={`/contas?mes=${MES}`} className={buttonClasses('texto', { className: '-mr-3 text-sm' })}>
                  Ver todas
                </Link>
              </div>
              {proximos.length === 0 ? (
                <p className="rounded-card border border-borda bg-superficie p-4 text-texto-sec">
                  Tudo pago neste mês.
                </p>
              ) : (
                <ul className="divide-y divide-borda rounded-card border border-borda bg-superficie">
                  {proximos.slice(0, MAX_PROXIMOS).map((c) => (
                    <ContaItem key={c.id} conta={c} nome={nomeDe(c)} responsavel={responsavelDe(c)} />
                  ))}
                </ul>
              )}
              {proximos.length > MAX_PROXIMOS && (
                <p className="text-sm text-texto-sec">E mais {proximos.length - MAX_PROXIMOS} na tela Contas.</p>
              )}
            </section>
          </>
        )}
      </PageContent>
    </>
  )
}
