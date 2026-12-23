import { useQuery } from '@tanstack/react-query'
import { api, URL_API } from '../lib/api'
import type { Termo } from '../lib/tipos'
import { Markdown } from '../modulo/Markdown'

/** Troca {api} e {github} no passo a passo, para o bixo copiar o comando pronto. */
function preencherComoObter(texto: string, github: string): string {
  return texto.replaceAll('{api}', URL_API.replace(/\/$/, '')).replaceAll('{github}', github || 'SEU_USUARIO_DO_GITHUB')
}

export function CodigoVerificacao({
  comoObter,
  termos,
  quantos,
  minimo,
  codigo,
  aoMudar,
}: {
  comoObter: string
  termos: Termo[]
  /** Acima de 1: o exercício tem vários códigos, e o bixo cola os que achou. */
  quantos: number
  minimo: number
  codigo: string
  aoMudar: (codigo: string) => void
}) {
  const eu = useQuery({ queryKey: ['eu'], queryFn: api.eu })
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {/* O comando quebra a linha em vez de rolar: o bixo precisa ver a URL inteira para copiar. */}
      <div className="min-w-0 rounded-xl border border-linha bg-white/5 px-4 py-1 [&_pre]:break-all [&_pre]:whitespace-pre-wrap">
        <Markdown texto={preencherComoObter(comoObter, eu.data?.github ?? '')} termos={termos} />
      </div>
      {quantos > 1 ? (
        <label className="grid max-w-sm gap-2 text-sm text-suave">
          Os códigos que você achou, um por linha (pelo menos {minimo} de {quantos})
          <textarea
            autoComplete="off"
            spellCheck={false}
            rows={Math.min(quantos, 6)}
            placeholder={'ABCD-EFGH\nIJKL-MNOP'}
            value={codigo}
            onChange={(e) => aoMudar(e.target.value)}
            className="rounded-xl border border-linha-2 bg-lateral px-3 py-2 font-mono tracking-wider text-tinta uppercase placeholder:text-apagado"
          />
        </label>
      ) : (
        <label className="grid max-w-xs gap-2 text-sm text-suave">
          O código que você recebeu
          <input
            autoComplete="off"
            spellCheck={false}
            placeholder="ABCD-EFGH"
            value={codigo}
            onChange={(e) => aoMudar(e.target.value)}
            className="min-h-11 rounded-xl border border-linha-2 bg-lateral px-3 font-mono tracking-wider text-tinta uppercase placeholder:text-apagado"
          />
        </label>
      )}
    </div>
  )
}
