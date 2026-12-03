import { useState } from 'react'
import { Droplets, Flame, Plug, Wifi } from 'lucide-react'
import { Link } from 'react-router'
import { PageContent } from '../../components/layout/PageContent'
import { TopBar } from '../../components/layout/TopBar'
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  ChipGroup,
  Input,
  ProgressBar,
  Select,
  StatusBadge,
  Stepper,
  Switch,
} from '../../components/ui'

/**
 * Vitrine dos componentes base (só existe em desenvolvimento, rota /vitrine).
 * Serve para conferir visual, foco e leitor de tela de cada peça isoladamente,
 * sem depender das telas. É uma versão caseira e leve do que o Storybook faz.
 */
export default function Vitrine() {
  const [pessoas, setPessoas] = useState(3)
  const [repete, setRepete] = useState(true)
  const [tipo, setTipo] = useState<'luz' | 'agua' | 'gas' | 'internet'>('luz')

  return (
    <>
      <TopBar title="Vitrine de componentes" back />
      <PageContent className="pb-10">
        <Secao titulo="Botões">
          <Button fullWidth>Primário</Button>
          <Button variant="secundario" fullWidth>
            Secundário
          </Button>
          <Button variant="perigo" fullWidth>
            Excluir minha conta
          </Button>
          <Button variant="texto">Esqueci minha senha</Button>
          <Button disabled fullWidth>
            Desabilitado
          </Button>
          <Link to="/" className={buttonClasses('secundario', { fullWidth: true })}>
            Link com cara de botão
          </Link>
        </Secao>

        <Secao titulo="Status">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="paga" />
            <StatusBadge status="pendente" />
            <StatusBadge status="atrasada" />
            <StatusBadge status="a_confirmar" />
            <Badge tone="alerta">Acima do padrão</Badge>
          </div>
        </Secao>

        <Secao titulo="Cartões">
          <Card variant="escuro">
            <p className="text-sm text-white/85">Total previsto em dezembro</p>
            <p className="valor text-3xl font-bold">R$ 1.842,30</p>
            <ProgressBar
              tone="claro"
              label="Pago do mês"
              value={1158.7}
              max={1842.3}
              valueText="R$ 1.158,70 de R$ 1.842,30"
              className="mt-3"
            />
          </Card>
          <Card>
            <p className="text-texto-sec">Cartão padrão: fundo branco, borda #E3E7EC, cantos de 16 px.</p>
          </Card>
        </Secao>

        <Secao titulo="Avisos">
          <Alert tone="alerta" title="Luz veio 32% acima do mês passado" action={<Link to="/contas/1" className="font-semibold underline">Ver por quê</Link>} />
          <Alert tone="atraso" title="Gás atrasado desde 28/11" />
          <Alert tone="info" title="2 contas esperando confirmação" />
        </Secao>

        <Secao titulo="Formulário">
          <Input label="Email" type="email" autoComplete="email" placeholder="voce@exemplo.com" />
          <Input label="Nome da casa" hint="Como vocês chamam a casa, ex.: Casa da Vila" />
          <Input label="Senha" type="password" error="A senha precisa ter pelo menos 8 caracteres" />
          <Select
            label="Responsável"
            options={[
              { value: 'm1', label: 'Ana' },
              { value: 'm2', label: 'Carlos' },
            ]}
          />
          <Stepper label="Número de pessoas" unidade="pessoas" value={pessoas} onChange={setPessoas} min={1} max={20} />
          <Switch label="Repete todo mês" descricao="Criamos a conta do próximo mês para você confirmar" checked={repete} onChange={setRepete} />
          <ChipGroup
            legend="Tipo de conta"
            value={tipo}
            onChange={setTipo}
            options={[
              { value: 'luz', label: 'Luz', icon: <Plug className="size-5" /> },
              { value: 'agua', label: 'Água', icon: <Droplets className="size-5" /> },
              { value: 'gas', label: 'Gás', icon: <Flame className="size-5" /> },
              { value: 'internet', label: 'Internet', icon: <Wifi className="size-5" /> },
            ]}
          />
        </Secao>
      </PageContent>
    </>
  )
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  )
}
