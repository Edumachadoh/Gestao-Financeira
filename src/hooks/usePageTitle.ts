import { useEffect } from 'react'

/**
 * Atualiza o título da aba/janela a cada tela. Numa SPA o título não muda sozinho, e é
 * ele que o leitor de tela anuncia ao trocar de página e que aparece no histórico.
 */
export function usePageTitle(titulo: string) {
  useEffect(() => {
    document.title = `${titulo} · Contas da Casa`
  }, [titulo])
}
