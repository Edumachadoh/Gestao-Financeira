import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import { ProvisaoCard } from '../../components/provisoes/ProvisaoCard'
import { Aviso, Button, Card, type AvisoInfo } from '../../components/ui'
import { formatarMoeda } from '../../lib/formatacao'
import { situacao, totalPorMes } from '../../lib/provisao'
import { atualizarProvisao, guardarNaProvisao, HOJE, listarProvisoes } from '../../services/provisorio'
import type { Provisao } from '../../types'
import { ProvisaoDialog } from './ProvisaoDialog'

/** Qual janela está aberta: criar, editar uma provisão, ou nenhuma. */
type Janela = { modo: 'nova' } | { modo: 'editar'; provisao: Provisao } | null

/**
 * Provisões: gastos grandes e previsíveis (IPTU, IPVA, material escolar) divididos em
 * pedacinhos mensais, para não pegarem a família de surpresa. Os cálculos ficam em lib/provisao.
 */
export default function Provisoes() {
  const [provisoes, setProvisoes] = useState<Provisao[] | null>(null)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [janela, setJanela] = useState<Janela>(null)
  const [aviso, setAviso] = useState<AvisoInfo | null>(null)

  useEffect(() => {
    let ativo = true
    listarProvisoes().then((lista) => ativo && setProvisoes(lista))
    return () => {
      ativo = false
    }
  }, [])

  // Mais urgentes primeiro (vencimento mais próximo). Completas vão para o fim: não pedem ação.
  const ordenadas = useMemo(() => {
    if (!provisoes) return []
    const completa = (p: Provisao) => Number(situacao(p, HOJE) === 'completa')
    return [...provisoes].sort((a, b) => completa(a) - completa(b) || a.vencimento.localeCompare(b.vencimento))
  }, [provisoes])
  const total = provisoes ? totalPorMes(provisoes, HOJE) : 0
  const emAndamento = ordenadas.filter((p) => situacao(p, HOJE) !== 'completa').length

  async function guardar(p: Provisao, valor: number, desfazendo = false) {
    setOcupadoId(p.id)
    try {
      const nova = await guardarNaProvisao(p.id, valor)
      setProvisoes((lista) => lista && lista.map((x) => (x.id === nova.id ? nova : x)))
      setAviso(
        desfazendo
          ? null
          : {
              texto: `${formatarMoeda(valor)} guardados para ${p.nome}.`,
              onDesfazer: () => guardar(nova, -valor, true),
            },
      )
    } catch {
      setAviso({ texto: 'Não foi possível salvar. Tente de novo.' })
    } finally {
      setOcupadoId(null)
    }
  }

  function aoSalvar(salva: Provisao, anterior?: Provisao) {
    setProvisoes((lista) => {
      const atual = lista ?? []
      return anterior ? atual.map((x) => (x.id === salva.id ? salva : x)) : [...atual, salva]
    })
    if (!anterior) {
      setAviso({ texto: `Provisão ${salva.nome} criada.` })
      return
    }
    // Desfazer a edição: grava de volta a versão anterior inteira.
    setAviso({
      texto: `Provisão ${salva.nome} atualizada.`,
      onDesfazer: async () => {
        setAviso(null)
        const { id, ...dados } = anterior
        try {
          const restaurada = await atualizarProvisao(id, dados)
          setProvisoes((lista) => lista && lista.map((x) => (x.id === id ? restaurada : x)))
        } catch {
          setAviso({ texto: 'Não foi possível desfazer. Tente de novo.' })
        }
      },
    })
  }

  return (
    <>
      <TopBar title="Provisões" />
      <PageContent>
        <p className="text-texto-sec">
          Gastos grandes que chegam uma vez por ano. Guardando um pouco todo mês, eles não apertam quando vencem.
        </p>

        {!provisoes ? (
          <p role="status" className="py-8 text-center text-texto-sec">
            Carregando provisões…
          </p>
        ) : (
          <>
            <Card as="section" variant="escuro" aria-labelledby="total-prov" className="flex flex-col gap-1 p-5">
              <h2 id="total-prov" className="font-sans text-sm font-medium text-white/85">
                Guardar por mês
              </h2>
              <p className="valor text-4xl font-bold">{formatarMoeda(total)}</p>
              <p className="text-sm text-white/85">
                {emAndamento === 0
                  ? 'Tudo guardado. Nenhum gasto grande pendente.'
                  : `Para ${emAndamento} ${emAndamento === 1 ? 'gasto previsto' : 'gastos previstos'}`}
              </p>
            </Card>

            {ordenadas.length === 0 ? (
              <Card>
                <p className="text-texto-sec">
                  Nenhuma provisão ainda. Pense nos gastos que vêm todo ano: IPVA, IPTU, material escolar, Natal.
                </p>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {ordenadas.map((p) => (
                  <ProvisaoCard
                    key={p.id}
                    provisao={p}
                    hoje={HOJE}
                    ocupado={ocupadoId === p.id}
                    onGuardar={(valor) => guardar(p, valor)}
                    onEditar={() => setJanela({ modo: 'editar', provisao: p })}
                  />
                ))}
              </div>
            )}

            <Button
              variant="secundario"
              fullWidth
              icon={<Plus className="size-5" />}
              onClick={() => setJanela({ modo: 'nova' })}
              aria-haspopup="dialog"
            >
              Nova provisão
            </Button>
          </>
        )}

        {/* key: cada provisão editada recria a janela, que então nasce preenchida com os dados dela. */}
        <ProvisaoDialog
          key={janela?.modo === 'editar' ? janela.provisao.id : 'nova'}
          open={janela !== null}
          onClose={() => setJanela(null)}
          hoje={HOJE}
          provisao={janela?.modo === 'editar' ? janela.provisao : undefined}
          onSalva={aoSalvar}
        />
      </PageContent>
      <Aviso aviso={aviso} onFechar={() => setAviso(null)} />
    </>
  )
}
