import { useMutation } from '@tanstack/react-query'
import { Lightbulb } from 'lucide-react'
import type { Dica as TDica, Termo } from '../lib/tipos'
import { Markdown } from '../modulo/Markdown'

/**
 * Botão "Ver dica". A dica é um exemplo parecido, nunca a resposta (seção 4 da especificação).
 * Abrir fica registrado, e o TL vê quantos precisaram dela.
 */
export function Dica({
  desafioId,
  termos,
  abrir,
}: {
  desafioId: string
  termos: Termo[]
  abrir: (desafioId: string) => Promise<TDica>
}) {
  const dica = useMutation({ mutationFn: () => abrir(desafioId) })

  if (!dica.data)
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="botao-fantasma" disabled={dica.isPending} onClick={() => dica.mutate()}>
          <Lightbulb aria-hidden className="size-4" /> {dica.isPending ? 'Abrindo…' : 'Ver dica'}
        </button>
        <span className="text-sm text-apagado">Um exemplo parecido. Não conta contra você.</span>
        {dica.isError && (
          <p role="alert" className="w-full text-sm text-alerta">
            Não deu para abrir a dica. Tente de novo.
          </p>
        )}
      </div>
    )

  return (
    <aside aria-label="Dica" className="rounded-xl border-l-4 border-dados bg-white/5 px-4 py-3">
      <b className="flex items-center gap-2 font-display text-dados">
        <Lightbulb aria-hidden className="size-4" /> Dica
      </b>
      <Markdown texto={dica.data.texto} termos={termos} />
      {dica.data.arquivo && (
        <figure className="mt-2">
          <figcaption className="mb-1 font-mono text-xs text-apagado">{dica.data.arquivo.nome}</figcaption>
          <pre className="overflow-x-auto rounded-xl bg-lateral p-4 font-mono text-[13.5px] leading-relaxed">
            {dica.data.arquivo.conteudo}
          </pre>
        </figure>
      )}
    </aside>
  )
}
