import type { Alternativas as TAlternativas } from '../lib/tipos'

/** Lista de alternativas: rádio quando só uma vale, caixa de seleção quando `multiplas`. */
export function Alternativas({
  nome,
  legenda,
  campos,
  escolhidas,
  aoMudar,
}: {
  nome: string
  legenda: string
  campos: TAlternativas
  escolhidas: string[]
  aoMudar: (escolhidas: string[]) => void
}) {
  const tipo = campos.multiplas ? 'checkbox' : 'radio'
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm text-suave">
        {legenda}
        {campos.multiplas && ' (marque todas que valem)'}
      </legend>
      {campos.alternativas.map((a) => {
        const marcada = escolhidas.includes(a.id)
        return (
          <label
            key={a.id}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
              marcada ? 'border-white bg-white/10' : 'border-linha-2 hover:bg-white/5'
            }`}
          >
            <input
              type={tipo}
              name={nome}
              value={a.id}
              checked={marcada}
              onChange={() =>
                aoMudar(
                  campos.multiplas
                    ? marcada
                      ? escolhidas.filter((x) => x !== a.id)
                      : [...escolhidas, a.id]
                    : [a.id],
                )
              }
              className="mt-1 accent-white"
            />
            <span>{a.texto}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
