import { useState, type SubmitEvent } from 'react'
import { Pencil, PiggyBank } from 'lucide-react'
import { formatarData, formatarMoeda } from '../../lib/formatacao'
import { faltaGuardar, guardarPorMes, mesesParaGuardar, situacao } from '../../lib/provisao'
import type { DataISO, Provisao } from '../../types'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'
import { MoneyInput } from '../ui/MoneyInput'
import { ProgressBar } from '../ui/ProgressBar'

interface ProvisaoCardProps {
  provisao: Provisao
  hoje: DataISO
  ocupado: boolean
  onGuardar: (valor: number) => void
  onEditar: () => void
}

/**
 * Uma provisão: quanto custa, quando vence, quanto já foi guardado (barra) e quanto guardar
 * por mês. O botão "Guardar dinheiro" abre um campo já preenchido com o valor do mês.
 * Na maioria das vezes é só confirmar.
 */
export function ProvisaoCard({ provisao: p, hoje, ocupado, onGuardar, onEditar }: ProvisaoCardProps) {
  const [guardando, setGuardando] = useState(false)
  const porMes = guardarPorMes(p, hoje)
  const falta = faltaGuardar(p)
  const meses = mesesParaGuardar(hoje, p.vencimento)
  const sit = situacao(p, hoje)
  const pct = Math.round((p.valorGuardado / p.valorTotal) * 100)
  const tituloId = `prov-${p.id}`

  return (
    <article aria-labelledby={tituloId} className="flex flex-col gap-3 rounded-card border border-borda bg-superficie p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primaria-suave text-primaria"
        >
          <PiggyBank className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 id={tituloId} className="truncate font-sans font-semibold">
              {p.nome}
            </h3>
            <p className="valor shrink-0 font-semibold">{formatarMoeda(p.valorTotal)}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-texto-sec">Vence em {formatarData(p.vencimento)}</p>
            {sit === 'completa' && <Badge tone="sucesso">Tudo guardado</Badge>}
            {sit === 'vencida' && <Badge tone="atraso">Venceu</Badge>}
          </div>
        </div>
        <IconButton
          label={`Editar ${p.nome}`}
          icon={<Pencil className="size-5" />}
          onClick={onEditar}
          aria-haspopup="dialog"
          className="-mt-2 -mr-2"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <ProgressBar
          label={`Guardado para ${p.nome}`}
          value={p.valorGuardado}
          max={p.valorTotal}
          valueText={`${pct}%: ${formatarMoeda(p.valorGuardado)} de ${formatarMoeda(p.valorTotal)}`}
        />
        <p className="text-sm text-texto-sec">
          Guardado: <span className="valor font-medium text-texto">{formatarMoeda(p.valorGuardado)}</span> ({pct}%)
          {falta > 0 && <> · faltam {formatarMoeda(falta)}</>}
        </p>
      </div>

      {sit !== 'completa' && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-primaria-suave px-3 py-2.5">
          <p className="text-sm text-texto">
            {sit === 'vencida' || meses <= 1 ? 'Guardar agora' : `Guardar por mês (${meses} meses)`}
          </p>
          <p className="valor text-lg font-bold text-primaria">{formatarMoeda(porMes)}</p>
        </div>
      )}

      {sit !== 'completa' &&
        (guardando ? (
          <FormGuardar
            nome={p.nome}
            sugestao={porMes}
            maximo={falta}
            ocupado={ocupado}
            onConfirmar={(valor) => {
              onGuardar(valor)
              setGuardando(false)
            }}
            onCancelar={() => setGuardando(false)}
          />
        ) : (
          <Button variant="secundario" fullWidth onClick={() => setGuardando(true)} disabled={ocupado}>
            Guardar dinheiro
          </Button>
        ))}
    </article>
  )
}

interface FormGuardarProps {
  nome: string
  sugestao: number
  maximo: number
  ocupado: boolean
  onConfirmar: (valor: number) => void
  onCancelar: () => void
}

function FormGuardar({ nome, sugestao, maximo, ocupado, onConfirmar, onCancelar }: FormGuardarProps) {
  const [centavos, setCentavos] = useState<number | null>(Math.round(sugestao * 100))
  const [erro, setErro] = useState<string | undefined>()

  function confirmar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!centavos) return setErro('Digite quanto você guardou.')
    // Guardar mais do que falta não faz sentido aqui. O excedente iria para outra provisão.
    if (centavos > Math.round(maximo * 100)) return setErro(`Faltam só ${formatarMoeda(maximo)} para completar.`)
    onConfirmar(centavos / 100)
  }

  return (
    <form onSubmit={confirmar} noValidate className="flex flex-col gap-3 rounded-xl bg-fundo p-3">
      <MoneyInput
        label={`Quanto você guardou para ${nome}?`}
        hint="Já vem com o valor do mês. Mude se guardou outro valor."
        centavos={centavos}
        onChange={(c) => {
          setCentavos(c)
          setErro(undefined)
        }}
        error={erro}
        autoFocus
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={ocupado} className="flex-1">
          Confirmar
        </Button>
        <Button variant="secundario" onClick={onCancelar} className="flex-1">
          Cancelar
        </Button>
      </div>
    </form>
  )
}
