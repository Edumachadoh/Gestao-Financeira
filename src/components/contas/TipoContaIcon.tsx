import {
  Building2,
  CreditCard,
  Droplets,
  Ellipsis,
  Flame,
  HandCoins,
  KeyRound,
  Landmark,
  Pill,
  Shirt,
  ShoppingCart,
  Smartphone,
  Tag,
  Tv,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { TipoDaConta } from '../../types'

/** Ícone de cada tipo. Fica nos componentes (não em lib) porque é visual, não regra de negócio. */
const ICONES: Record<TipoDaConta, LucideIcon> = {
  luz: Zap,
  agua: Droplets,
  gas: Flame,
  internet: Wifi,
  aluguel: KeyRound,
  condominio: Building2,
  celular: Smartphone,
  streaming: Tv,
  iptu: Landmark,
  alimentacao: ShoppingCart,
  roupas: Shirt,
  farmacia: Pill,
  financiamento: HandCoins,
  parcela: CreditCard,
  outros: Ellipsis,
  // Categorias criadas pela família usam uma etiqueta genérica.
  personalizada: Tag,
}

/** Sempre decorativo (aria-hidden): o nome do tipo aparece em texto ao lado. */
export function TipoContaIcon({ tipo, className = 'size-5' }: { tipo: TipoDaConta; className?: string }) {
  const Icone = ICONES[tipo]
  return <Icone aria-hidden="true" className={className} />
}
