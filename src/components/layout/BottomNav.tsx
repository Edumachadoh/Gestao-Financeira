import { ChartColumn, House, PiggyBank, Plus, ReceiptText, type LucideIcon } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { cx } from '../../lib/cx'

interface Aba {
  to: string
  label: string
  Icone: LucideIcon
}

const ABAS_ESQUERDA: Aba[] = [
  { to: '/', label: 'Início', Icone: House },
  { to: '/contas', label: 'Contas', Icone: ReceiptText },
]
const ABAS_DIREITA: Aba[] = [
  { to: '/analises', label: 'Análises', Icone: ChartColumn },
  { to: '/provisoes', label: 'Provisões', Icone: PiggyBank },
]

function ItemAba({ to, label, Icone }: Aba) {
  return (
    <li>
      {/* NavLink coloca aria-current="page" sozinho na aba ativa: o leitor de tela anuncia
          "Contas, página atual". `end` em "/" evita que Início fique ativo em toda rota. */}
      <NavLink
        to={to}
        end={to === '/'}
        className={({ isActive }) =>
          cx(
            'flex h-nav flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
            isActive ? 'text-primaria' : 'text-texto-sec hover:text-texto',
          )
        }
      >
        {({ isActive }) => (
          <>
            {/* Além da cor, a aba ativa ganha um fundo atrás do ícone: o estado não depende só da cor. */}
            <span
              aria-hidden="true"
              className={cx('flex h-7 w-12 items-center justify-center rounded-full', isActive && 'bg-primaria-suave')}
            >
              <Icone className="size-5" strokeWidth={isActive ? 2.4 : 2} />
            </span>
            {label}
          </>
        )}
      </NavLink>
    </li>
  )
}

/**
 * Barra inferior fixa. A tela de Nova conta abre por cima e esconde a barra, por isso o
 * botão central é um Link comum, sem estado "ativo".
 *
 * Trade-off de layout: no notebook a barra continua embaixo, centralizada (max-w-xl).
 * Uma barra lateral seria mais natural em tela larga, mas duplicaria a navegação.
 * Fica para depois, se o uso no computador for relevante.
 */
export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-superficie pb-safe"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {ABAS_ESQUERDA.map((aba) => (
          <ItemAba key={aba.to} {...aba} />
        ))}
        <li className="flex justify-center">
          <Link
            to="/contas/nova"
            className="group flex h-nav flex-col items-center justify-end gap-1 pb-1.5 text-xs font-semibold text-primaria"
          >
            {/* O círculo "sobe" acima da barra (-mt) para destacar a ação principal do app. */}
            <span
              aria-hidden="true"
              className="-mt-6 flex size-14 items-center justify-center rounded-full bg-primaria text-white shadow-lg ring-4 ring-fundo transition-colors group-hover:bg-primaria-escura"
            >
              <Plus className="size-7" strokeWidth={2.5} />
            </span>
            Nova conta
          </Link>
        </li>
        {ABAS_DIREITA.map((aba) => (
          <ItemAba key={aba.to} {...aba} />
        ))}
      </ul>
    </nav>
  )
}
