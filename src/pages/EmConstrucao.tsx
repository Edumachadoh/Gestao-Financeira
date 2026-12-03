import type { ReactNode } from 'react'
import { Construction } from 'lucide-react'
import { PageContent } from '../components/layout/PageContent'
import { TopBar } from '../components/layout/TopBar'
import { Card } from '../components/ui'

interface EmConstrucaoProps {
  titulo: string
  fase: 2 | 3
  back?: boolean
  action?: ReactNode
}

/** Tela provisória da Fase 1: só garante que a rota e a navegação funcionam. */
export function EmConstrucao({ titulo, fase, back, action }: EmConstrucaoProps) {
  return (
    <>
      <TopBar title={titulo} back={back} action={action} />
      <PageContent>
        <Card className="flex items-center gap-3 text-texto-sec">
          <Construction aria-hidden="true" className="size-6 shrink-0" />
          <p>Esta tela será construída na Fase {fase}.</p>
        </Card>
      </PageContent>
    </>
  )
}
