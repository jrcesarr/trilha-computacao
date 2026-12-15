export function Associar({
  esquerda,
  direita,
  repete = false,
  pares,
  aoMudar,
}: {
  esquerda: string[]
  direita: string[]
  /** Classificar: a mesma resposta pode ser usada em mais de uma linha. */
  repete?: boolean
  pares: Record<string, string>
  aoMudar: (pares: Record<string, string>) => void
}) {
  const usadas = new Set(Object.values(pares))
  return (
    <div className="grid gap-2">
      {esquerda.map((e, i) => (
        <div
          key={e}
          className="grid items-center gap-2 rounded-xl border border-linha-2 bg-lateral px-3 py-2 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)]"
        >
          <label htmlFor={`par-${i}`} className="font-mono text-[13.5px]">
            {e}
          </label>
          <select
            id={`par-${i}`}
            value={pares[e] ?? ''}
            onChange={(ev) => {
              const novo = { ...pares }
              if (ev.target.value) novo[e] = ev.target.value
              else delete novo[e]
              aoMudar(novo)
            }}
            className="min-h-10 rounded-lg border border-linha-2 bg-fundo px-3"
          >
            <option value="">Escolha…</option>
            {direita.map((d) => (
              <option key={d} value={d} disabled={!repete && usadas.has(d) && pares[e] !== d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  )
}
