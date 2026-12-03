import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout, PlainLayout } from './components/layout/AppLayout'
import Painel from './pages/Painel'
import Contas from './pages/Contas'
import NovaConta from './pages/NovaConta'
import Login from './pages/Login'
import CriarCasa from './pages/CriarCasa'
import DetalheConta from './pages/DetalheConta'
import Configuracoes from './pages/Configuracoes'
import Provisoes from './pages/Provisoes'

/*
 * Trade-off de carregamento: as telas do dia a dia entram no pacote principal (abrem na hora).
 * Análises é a única que leva o Recharts (~100 kB comprimido) e a Vitrine só existe em
 * desenvolvimento, então as duas são carregadas sob demanda com lazy(). Num PWA a diferença
 * pesa menos, porque o service worker já deixa tudo em cache depois da 1ª visita.
 * Na Fase 3 o Detalhe da conta também passa a usar gráfico e deve virar lazy.
 */
const Analises = lazy(() => import('./pages/Analises'))
// O ternário com import.meta.env.DEV deixa o código da Vitrine fora do build de produção.
const Vitrine = import.meta.env.DEV ? lazy(() => import('./pages/Vitrine')) : () => null

function Carregando({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6 text-center text-texto-sec" role="status">Carregando…</p>}>{children}</Suspense>
  )
}

export const router = createBrowserRouter([
  {
    // Telas principais: com a barra inferior.
    element: <AppLayout />,
    children: [
      { index: true, element: <Painel /> },
      { path: 'contas', element: <Contas /> },
      { path: 'analises', element: <Carregando><Analises /></Carregando> },
      { path: 'provisoes', element: <Provisoes /> },
    ],
  },
  {
    // Telas de fluxo/detalhe: sem a barra, com botão Voltar.
    // A proteção de rota (redirecionar para /login sem sessão) entra na Fase 2, junto do login.
    element: <PlainLayout />,
    children: [
      { path: 'login', element: <Login /> },
      { path: 'criar-casa', element: <CriarCasa /> },
      { path: 'contas/nova', element: <NovaConta /> },
      { path: 'contas/:id', element: <DetalheConta /> },
      { path: 'configuracoes', element: <Configuracoes /> },
      ...(import.meta.env.DEV ? [{ path: 'vitrine', element: <Carregando><Vitrine /></Carregando> }] : []),
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
