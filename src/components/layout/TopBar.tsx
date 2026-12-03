import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { usePageTitle } from '../../hooks/usePageTitle'
import { IconButton } from '../ui/IconButton'

interface TopBarProps {
  title: string
  /** Mostra a seta de voltar (telas secundárias). */
  back?: boolean
  /** Ação à direita, ex.: um IconButton de engrenagem. */
  action?: ReactNode
}

/** Cabeçalho das telas: título (h1), voltar opcional e uma ação à direita. */
export function TopBar({ title, back = false, action }: TopBarProps) {
  usePageTitle(title)
  const navigate = useNavigate()
  const location = useLocation()

  function voltar() {
    // Se a pessoa abriu o link direto (ou pelo ícone do PWA), não há histórico:
    // navigate(-1) sairia do app. Nesse caso volta para o Início.
    if (location.key === 'default') navigate('/')
    else navigate(-1)
  }

  return (
    <header className="sticky top-0 z-10 bg-fundo/95 pt-safe backdrop-blur">
      <div className="mx-auto flex min-h-14 max-w-xl items-center gap-1 px-safe">
        {back && (
          <IconButton label="Voltar" icon={<ArrowLeft className="size-6" />} onClick={voltar} className="-ml-2.5" />
        )}
        <h1 className="flex-1 truncate text-xl font-bold">{title}</h1>
        {action}
      </div>
    </header>
  )
}
