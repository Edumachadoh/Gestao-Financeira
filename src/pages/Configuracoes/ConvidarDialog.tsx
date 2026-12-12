import { useState, type SubmitEvent } from 'react'
import { Button, ChipGroup, Dialog, Input } from '../../components/ui'
import { MAX_NOME_PESSOA, validarConvite, type FormConvite } from '../../lib/casa'
import { convidarPessoa } from '../../services/provisorio'
import type { Membro, PapelMembro } from '../../types'

const VAZIO: FormConvite = { nome: '', email: '', papel: 'membro' }

interface ConvidarDialogProps {
  open: boolean
  onClose: () => void
  membros: Membro[]
  onConvidada: (pessoa: Membro) => void
}

/** "+ Convidar pessoa": nome, e-mail e o que a pessoa poderá fazer. */
export function ConvidarDialog({ open, onClose, membros, onConvidada }: ConvidarDialogProps) {
  const [form, setForm] = useState<FormConvite>(VAZIO)
  const [tentou, setTentou] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroServidor, setErroServidor] = useState<string | null>(null)

  const validacao = validarConvite(form, membros)
  const erros = tentou && !validacao.ok ? validacao.erros : {}

  function fechar() {
    setForm(VAZIO)
    setTentou(false)
    setErroServidor(null)
    onClose()
  }

  async function enviar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (salvando) return
    setTentou(true)
    if (!validacao.ok) return
    setSalvando(true)
    try {
      onConvidada(await convidarPessoa(validacao.dados))
      fechar()
    } catch (err) {
      setErroServidor(err instanceof Error ? err.message : 'Não foi possível enviar o convite. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  const mudar = (parcial: Partial<FormConvite>) => {
    setForm((f) => ({ ...f, ...parcial }))
    setErroServidor(null)
  }

  return (
    <Dialog open={open} onClose={fechar} title="Convidar pessoa">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
        <Input
          label="Nome"
          data-autofocus
          autoComplete="off"
          autoCapitalize="words"
          maxLength={MAX_NOME_PESSOA}
          value={form.nome}
          onChange={(e) => mudar({ nome: e.target.value })}
          error={erros.nome}
        />
        <Input
          label="E-mail"
          hint="A pessoa recebe um link para entrar na casa."
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={form.email}
          onChange={(e) => mudar({ email: e.target.value })}
          error={erros.email}
        />
        <ChipGroup<PapelMembro>
          legend="O que a pessoa pode fazer"
          columns={2}
          value={form.papel}
          onChange={(papel) => mudar({ papel })}
          options={[
            { value: 'membro', label: 'Membro' },
            { value: 'administrador', label: 'Administrador' },
          ]}
        />
        {/* A diferença explicada em palavras: "administrador" sozinho não diz nada para muita gente. */}
        <p className="-mt-2 text-sm text-texto-sec">
          {form.papel === 'membro'
            ? 'Membro vê as contas da casa, paga e cadastra contas no próprio nome.'
            : 'Administrador também cadastra contas no nome de outras pessoas, convida gente e muda os dados da casa.'}
        </p>
        {erroServidor && (
          <p role="alert" className="text-sm font-medium text-atraso">
            {erroServidor}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secundario" onClick={fechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando} aria-busy={salvando || undefined}>
            {salvando ? 'Enviando…' : 'Enviar convite'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
