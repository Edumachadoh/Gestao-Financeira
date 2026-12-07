import { useState, type SubmitEvent } from 'react'
import { formatarMoeda } from '../../lib/formatacao'
import { centavosParaReais, subtrairReais } from '../../lib/moeda'
import type { Conta } from '../../types'
import { Button } from '../ui/Button'
import { MoneyInput } from '../ui/MoneyInput'
import { Switch } from '../ui/Switch'

interface PagamentoAtrasadoProps {
  conta: Conta
  ocupado: boolean
  onConfirmar: (valorPago: number) => void
  onCancelar: () => void
}

/**
 * Painel aberto ao pagar uma conta ATRASADA. Conta paga com atraso costuma vir com multa
 * e juros, e esse valor alimenta o cartão "Multas e juros pagos" das Análises.
 * - Interruptor ligado (padrão): pagou o valor da fatura. É só confirmar.
 * - Desligado: aparece o campo para digitar quanto pagou de fato, já preenchido com o valor
 *   da fatura para a pessoa só ajustar.
 * O padrão é "igual" porque muita conta atrasada poucos dias ainda é paga sem multa,
 * e assim o caso comum continua com 2 toques.
 */
export function PagamentoAtrasado({ conta, ocupado, onConfirmar, onCancelar }: PagamentoAtrasadoProps) {
  const [igual, setIgual] = useState(true)
  const [centavos, setCentavos] = useState<number | null>(Math.round(conta.valor * 100))
  const [erro, setErro] = useState<string | undefined>()

  const valorDigitado = centavos === null ? null : centavosParaReais(centavos)
  const diferenca = valorDigitado === null ? 0 : subtrairReais(valorDigitado, conta.valor)

  function confirmar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (igual) return onConfirmar(conta.valor)
    if (valorDigitado === null) {
      setErro('Digite quanto você pagou.')
      return
    }
    onConfirmar(valorDigitado)
  }

  return (
    <form
      onSubmit={confirmar}
      noValidate
      aria-label={`Pagamento atrasado de ${formatarMoeda(conta.valor)}`}
      className="mt-2 flex flex-col gap-3 rounded-xl bg-fundo p-3"
    >
      <Switch
        label="Valor pago igual ao da fatura"
        descricao={igual ? `Paguei ${formatarMoeda(conta.valor)}` : 'Paguei um valor diferente'}
        checked={igual}
        onChange={(v) => {
          setIgual(v)
          setErro(undefined)
        }}
        autoFocus
      />

      {!igual && (
        <>
          <MoneyInput
            label="Quanto você pagou?"
            hint="Olhe o comprovante. A diferença para a fatura é registrada como multa e juros."
            centavos={centavos}
            onChange={(c) => {
              setCentavos(c)
              setErro(undefined)
            }}
            error={erro}
            autoFocus
          />
          {/* Mostra o efeito do valor digitado antes de confirmar, sem precisar fazer a conta de cabeça. */}
          {diferenca > 0 && (
            <p className="text-sm font-medium text-alerta">
              {formatarMoeda(diferenca)} de multa e juros
            </p>
          )}
        </>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={ocupado} className="flex-1">
          Confirmar pagamento
        </Button>
        <Button variant="secundario" onClick={onCancelar} className="flex-1">
          Cancelar
        </Button>
      </div>
    </form>
  )
}
