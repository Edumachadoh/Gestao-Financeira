import { useState } from 'react'
import { formatarDataCurta } from '../../lib/formatacao'
import type { Conta } from '../../types'
import { Button } from '../ui/Button'
import { MoneyInput } from '../ui/MoneyInput'
import { TipoContaIcon } from './TipoContaIcon'

interface ContaConfirmarItemProps {
  conta: Conta
  nome: string
  ocupado: boolean
  onConfirmar: (valor: number) => void
}

/**
 * Conta recorrente gerada pelo histórico. O valor vem sugerido (o do mês passado) e é
 * editável, porque contas como luz e condomínio mudam todo mês. Um toque em "Confirmar" e
 * ela vira uma conta normal a pagar.
 */
export function ContaConfirmarItem({ conta, nome, ocupado, onConfirmar }: ContaConfirmarItemProps) {
  const [centavos, setCentavos] = useState<number | null>(Math.round(conta.valor * 100))

  return (
    <li className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-alerta-fundo text-alerta"
        >
          <TipoContaIcon tipo={conta.tipo} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{nome}</p>
          <p className="text-sm text-texto-sec">Vence em {formatarDataCurta(conta.vencimento)}</p>
        </div>
      </div>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <MoneyInput
            // O nome da conta entra no rótulo: na página há vários campos de valor, e o leitor
            // de tela precisa dizer de qual conta é cada um.
            label={`Valor de ${nome}`}
            hideLabel
            centavos={centavos}
            onChange={setCentavos}
          />
        </div>
        <Button disabled={ocupado || !centavos} onClick={() => centavos && onConfirmar(centavos / 100)}>
          Confirmar
        </Button>
      </div>
    </li>
  )
}
