import { X } from 'lucide-react'
import { IconButton } from '../../components/ui'

export interface AvisoInfo {
  texto: string
  /** Se existir, mostra o botão "Desfazer". */
  onDesfazer?: () => void
}

/**
 * Aviso flutuante logo acima da barra inferior, onde o polegar está.
 * - O contêiner role="status" fica sempre no DOM: leitores de tela só anunciam mudanças
 *   dentro de uma região "viva" que já existia antes.
 * - Não some sozinho de propósito: um aviso com botão que desaparece em poucos segundos
 *   não dá tempo a quem lê devagar ou usa leitor de tela (WCAG 2.2.1). Ele sai quando a
 *   pessoa fecha ou faz outra ação.
 */
export function Aviso({ aviso, onFechar }: { aviso: AvisoInfo | null; onFechar: () => void }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+0.75rem)] z-30 px-4"
    >
      {aviso && (
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center gap-2 rounded-xl bg-texto py-1.5 pr-1.5 pl-4 text-white shadow-lg">
          <p className="flex-1 text-sm">{aviso.texto}</p>
          {aviso.onDesfazer && (
            <button
              type="button"
              onClick={aviso.onDesfazer}
              className="min-h-11 rounded-lg px-3 text-sm font-semibold underline underline-offset-4 hover:bg-white/15"
            >
              Desfazer
            </button>
          )}
          <IconButton label="Fechar aviso" icon={<X className="size-5" />} tone="claro" onClick={onFechar} />
        </div>
      )}
    </div>
  )
}
