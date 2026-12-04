import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/**
 * Janela modal ("pop-up") usando o <dialog> nativo com showModal().
 * Trade-off: uma lib (Radix, Headless UI) daria mais controle de animação, mas o <dialog>
 * nativo já entrega o essencial de acessibilidade sem dependência:
 * - prende o foco dentro da janela e deixa o fundo inerte (não clicável nem lido);
 * - fecha com Esc (e com o gesto "voltar" do Android);
 * - devolve o foco ao botão que abriu a janela quando ela fecha.
 *
 * No celular aparece como "folha" saindo de baixo (perto do polegar); a partir de 640 px,
 * centralizada.
 *
 * Atenção: se o conteúdo tiver um <form>, renderize o Dialog FORA de outros <form>.
 * Formulário dentro de formulário é HTML inválido e o navegador ignora o de dentro.
 */
export function Dialog({ open, onClose, title, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // O <dialog> é controlado por métodos (showModal/close), não por atributo; o efeito
  // sincroniza a prop `open` com o estado real do elemento.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // Sem isso o foco iria para o 1º botão (Fechar). O React não renderiza o atributo
      // `autofocus`, por isso o campo que deve receber o foco é marcado com data-autofocus.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Disparado pelo Esc e pelo close(): mantém o estado do React em sincronia.
      onClose={onClose}
      // Toque no fundo escuro (fora da caixa) fecha. O alvo é o próprio <dialog> só nesse caso.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className={
        // max-h + overflow: listas longas (ex.: editar categorias) rolam dentro da janela.
        'mx-0 mt-auto mb-0 max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain ' +
        'rounded-t-card bg-superficie p-0 text-texto shadow-xl ' +
        'backdrop:bg-texto/50 sm:m-auto sm:max-w-md sm:rounded-card'
      }
    >
      {/* Cabeçalho fixo: o título e o "Fechar" continuam à vista quando o conteúdo rola. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-superficie px-4 pt-3 pb-1">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <IconButton label="Fechar" icon={<X className="size-5" />} onClick={onClose} className="-mr-2" />
      </div>
      <div className="flex flex-col gap-4 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}
