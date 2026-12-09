import { useMemo, useState, type SubmitEvent } from 'react'
import { Button, Dialog, Input, MoneyInput } from '../../components/ui'
import { formatarMoeda } from '../../lib/formatacao'
import {
  formDeProvisao,
  guardarPorMes,
  MAX_NOME_PROVISAO,
  mesesParaGuardar,
  validarNovaProvisao,
  type FormNovaProvisao,
} from '../../lib/provisao'
import { atualizarProvisao, criarProvisao } from '../../services/provisorio'
import type { DataISO, Provisao } from '../../types'

interface ProvisaoDialogProps {
  open: boolean
  onClose: () => void
  hoje: DataISO
  /** Com provisão = editar (campos preenchidos); sem = criar. */
  provisao?: Provisao
  onSalva: (salva: Provisao, anterior?: Provisao) => void
}

const VAZIO: FormNovaProvisao = { nome: '', valorCentavos: null, vencimento: '', guardadoCentavos: null }

/**
 * Uma janela só para criar e editar: os campos e as regras são os mesmos, e assim as duas
 * telas nunca ficam diferentes. Trade-off: o componente tem um "modo", mas com 2 diferenças
 * apenas (título/botão e a regra da data antiga), o que ainda compensa.
 *
 * Quem usa deve passar uma `key` diferente por provisão: o formulário é preenchido na
 * montagem, então trocar a key recria a janela com os dados certos.
 */
export function ProvisaoDialog({ open, onClose, hoje, provisao, onSalva }: ProvisaoDialogProps) {
  const editando = provisao !== undefined
  const [form, setForm] = useState<FormNovaProvisao>(() => (provisao ? formDeProvisao(provisao) : VAZIO))
  const [tentou, setTentou] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroAoSalvar, setErroAoSalvar] = useState<string | null>(null)

  const validacao = useMemo(
    () => validarNovaProvisao(form, hoje, provisao?.vencimento),
    [form, hoje, provisao?.vencimento],
  )
  const erros = tentou && !validacao.ok ? validacao.erros : {}

  // Prévia ao vivo: a pessoa vê quanto vai pesar por mês antes de salvar.
  const previa = validacao.ok
    ? {
        porMes: guardarPorMes({ ...validacao.dados, id: '' }, hoje),
        meses: mesesParaGuardar(hoje, validacao.dados.vencimento),
      }
    : null

  function fechar() {
    setForm(provisao ? formDeProvisao(provisao) : VAZIO)
    setTentou(false)
    setErroAoSalvar(null)
    onClose()
  }

  async function salvar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (salvando) return
    if (!validacao.ok) {
      setTentou(true)
      return
    }
    setSalvando(true)
    try {
      const salva = provisao
        ? await atualizarProvisao(provisao.id, validacao.dados)
        : await criarProvisao(validacao.dados)
      onSalva(salva, provisao)
      setTentou(false)
      onClose()
      if (!provisao) setForm(VAZIO)
    } catch {
      setErroAoSalvar('Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  const atualizar = (parcial: Partial<FormNovaProvisao>) => {
    setForm((f) => ({ ...f, ...parcial }))
    setErroAoSalvar(null)
  }

  return (
    <Dialog open={open} onClose={fechar} title={editando ? `Editar ${provisao.nome}` : 'Nova provisão'}>
      <form onSubmit={salvar} noValidate className="flex flex-col gap-4">
        <Input
          label="Para que é?"
          placeholder="Ex.: IPVA, material escolar, Natal"
          data-autofocus
          autoComplete="off"
          autoCapitalize="sentences"
          maxLength={MAX_NOME_PROVISAO}
          value={form.nome}
          onChange={(e) => atualizar({ nome: e.target.value })}
          error={erros.nome}
        />
        <MoneyInput
          label="Quanto vai custar? (R$)"
          centavos={form.valorCentavos}
          onChange={(valorCentavos) => atualizar({ valorCentavos })}
          error={erros.valor}
        />
        <Input
          label="Quando vence?"
          type="date"
          // Na edição de uma provisão vencida, o seletor precisa aceitar a data antiga.
          min={provisao && provisao.vencimento < hoje ? provisao.vencimento : hoje}
          value={form.vencimento}
          onChange={(e) => atualizar({ vencimento: e.target.value })}
          error={erros.vencimento}
        />
        <MoneyInput
          label={editando ? 'Quanto já está guardado? (R$)' : 'Já tem algo guardado? (R$)'}
          hint={
            editando
              ? 'Corrija se o valor guardado estiver diferente. Vazio = nada guardado.'
              : 'Opcional. Deixe em branco se ainda não começou.'
          }
          centavos={form.guardadoCentavos}
          onChange={(guardadoCentavos) => atualizar({ guardadoCentavos })}
          error={erros.guardado}
        />

        {/* aria-live: a prévia é anunciada quando aparece ou muda. */}
        <div aria-live="polite">
          {previa &&
            (previa.porMes === 0 ? (
              <p className="rounded-xl bg-primaria-suave p-3 text-sm text-texto">Já está tudo guardado.</p>
            ) : (
              <p className="rounded-xl bg-primaria-suave p-3 text-sm text-texto">
                Guardando <strong className="valor text-primaria">{formatarMoeda(previa.porMes)}</strong>
                {previa.meses > 1 ? ` por mês durante ${previa.meses} meses` : ' agora'}, o dinheiro estará pronto no
                vencimento.
              </p>
            ))}
        </div>

        {erroAoSalvar && (
          <p role="alert" className="text-sm font-medium text-atraso">
            {erroAoSalvar}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secundario" onClick={fechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando}>
            {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Criar provisão'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
