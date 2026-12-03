/**
 * "Pular para o conteúdo": primeiro item do Tab, invisível até receber foco.
 * Quem usa teclado ou leitor de tela não precisa atravessar o cabeçalho a cada página.
 */
export function SkipLink() {
  return (
    <a
      href="#conteudo"
      className="sr-only rounded-xl bg-primaria px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
    >
      Pular para o conteúdo
    </a>
  )
}
