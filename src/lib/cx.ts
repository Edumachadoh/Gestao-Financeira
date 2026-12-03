/**
 * Junta classes CSS ignorando valores falsos: cx('a', cond && 'b').
 * Escrita à mão (5 linhas) em vez de instalar `clsx`, porque só precisamos do caso simples.
 * Limitação: não resolve conflitos do Tailwind (ex.: 'p-2' e 'p-4' juntas); para isso
 * existe a lib `tailwind-merge`. Os componentes evitam o problema aceitando só classes extras
 * de layout (margem, largura), nunca de cor ou espaçamento interno.
 */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
