import { ChevronDown, ChevronUp } from 'lucide-react'
import { mover } from './logica'

/** Ordenar com botões de subir e descer: funciona no teclado, no leitor de tela e no celular. */
export function Ordenar({
  blocos,
  ordem,
  aoMudar,
}: {
  blocos: { id: string; texto: string }[]
  ordem: string[]
  aoMudar: (ordem: string[]) => void
}) {
  const porId = Object.fromEntries(blocos.map((b) => [b.id, b]))
  return (
    <ol className="grid gap-2" aria-label="Blocos para ordenar">
      {ordem.map((id, i) => (
        <li key={id} className="flex items-center gap-3 rounded-xl border border-linha-2 bg-lateral px-3 py-2">
          <span className="w-5 text-center font-mono text-sm text-apagado">{i + 1}</span>
          <code className="flex-1 font-mono text-[13.5px]">{porId[id].texto}</code>
          <button
            type="button"
            onClick={() => aoMudar(mover(ordem, i, i - 1))}
            disabled={i === 0}
            className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronUp aria-hidden className="size-4" />
            <span className="sr-only">Subir {porId[id].texto}</span>
          </button>
          <button
            type="button"
            onClick={() => aoMudar(mover(ordem, i, i + 1))}
            disabled={i === ordem.length - 1}
            className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronDown aria-hidden className="size-4" />
            <span className="sr-only">Descer {porId[id].texto}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
