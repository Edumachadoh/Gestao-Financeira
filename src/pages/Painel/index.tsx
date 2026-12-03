import { Settings } from 'lucide-react'
import { Link } from 'react-router'
import { EmConstrucao } from '../EmConstrucao'

export default function Painel() {
  return (
    <EmConstrucao
      titulo="Início"
      fase={2}
      action={
        // A engrenagem navega, então é um link (não um botão), com nome acessível.
        <Link
          to="/configuracoes"
          aria-label="Configurações"
          title="Configurações"
          className="inline-flex size-11 items-center justify-center rounded-full hover:bg-borda"
        >
          <Settings aria-hidden="true" className="size-6" />
        </Link>
      }
    />
  )
}
