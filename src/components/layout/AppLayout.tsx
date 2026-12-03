import { Outlet } from 'react-router'
import { BottomNav } from './BottomNav'
import { SkipLink } from './SkipLink'

/** Layout das 4 telas principais: conteúdo + barra inferior fixa. */
export function AppLayout() {
  return (
    <>
      <SkipLink />
      <div className="min-h-dvh pb-com-nav">
        <Outlet />
      </div>
      <BottomNav />
    </>
  )
}

/** Layout das telas sem barra inferior (login, formulários, detalhes). */
export function PlainLayout() {
  return (
    <>
      <SkipLink />
      <div className="min-h-dvh pb-safe">
        <Outlet />
      </div>
    </>
  )
}
