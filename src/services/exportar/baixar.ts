/**
 * Faz o navegador baixar um arquivo gerado no próprio aparelho (nada passa por servidor).
 * O link temporário é o jeito padrão; no iPhone, o Safari abre o arquivo e oferece "Salvar".
 */
export function baixarArquivo(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  // Libera a memória depois que o navegador começou o download.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
