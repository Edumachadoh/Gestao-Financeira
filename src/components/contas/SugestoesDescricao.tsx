interface SugestoesDescricaoProps {
  sugestoes: string[]
  onEscolher: (descricao: string) => void
}

/**
 * Descrições já usadas, em botões tocáveis abaixo do campo.
 * Trade-off: o <datalist> nativo faria algo parecido sem código, mas no celular ele só
 * aparece depois de digitar, tem visual diferente em cada aparelho e no iOS fica escondido
 * acima do teclado. Botões visíveis mostram as opções antes da pessoa digitar qualquer letra.
 */
export function SugestoesDescricao({ sugestoes, onEscolher }: SugestoesDescricaoProps) {
  if (sugestoes.length === 0) return null
  return (
    <div role="group" aria-labelledby="sugestoes-titulo" className="-mt-2 flex flex-col gap-1.5">
      <p id="sugestoes-titulo" className="text-sm text-texto-sec">
        Usadas antes:
      </p>
      <ul className="flex flex-wrap gap-2">
        {sugestoes.map((s) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => onEscolher(s)}
              className="min-h-11 rounded-full border border-borda-campo bg-superficie px-4 text-sm font-medium text-texto transition-colors hover:border-primaria hover:bg-primaria-suave"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
