import { CircleCheck, CircleX, ExternalLink } from 'lucide-react'
import type { Verificacao } from '../lib/tipos'
import { ROTULOS_PARTES } from './logica'

export function Repositorio({
  modelo,
  verificacoes,
  jobDoCi = null,
  url,
  aoMudar,
}: {
  modelo: string
  verificacoes: Verificacao[]
  jobDoCi?: string | string[] | null
  url: string
  aoMudar: (url: string) => void
}) {
  return (
    <div className="grid gap-4">
      <a
        href={`https://github.com/${modelo}`}
        target="_blank"
        rel="noreferrer"
        className="flex w-fit items-center gap-2 rounded-xl bg-lateral px-4 py-3 font-mono text-sm hover:bg-white/10"
      >
        github.com/{modelo} <ExternalLink aria-hidden className="size-4" />
      </a>
      <div>
        <p className="mb-1.5 text-sm text-suave">O site vai conferir:</p>
        <ul className="grid gap-1 text-sm">
          {(['autor', 'repositorio', ...verificacoes] as const).map((v) => (
            <li key={v} className="flex items-center gap-2">
              <i aria-hidden className="size-1.5 rounded-full bg-suave" />{' '}
              {v === 'ci_verde' && typeof jobDoCi === 'string' ? (
                <span>
                  O job <code>{jobDoCi}</code> do CI passou
                </span>
              ) : v === 'ci_verde' && Array.isArray(jobDoCi) && jobDoCi.length ? (
                <span>
                  O CI tem os jobs{' '}
                  {jobDoCi.map((j, i) => (
                    <span key={j}>
                      {i > 0 && (i === jobDoCi.length - 1 ? ' e ' : ', ')}
                      <code>{j}</code>
                    </span>
                  ))}
                  , e todos passaram
                </span>
              ) : (
                ROTULOS_PARTES[v]
              )}
            </li>
          ))}
        </ul>
      </div>
      <label className="grid gap-2 text-sm text-suave">
        Link do seu PR
        <input
          type="url"
          inputMode="url"
          placeholder="https://github.com/dono/repositorio/pull/123"
          value={url}
          onChange={(e) => aoMudar(e.target.value)}
          className="min-h-11 rounded-xl border border-linha-2 bg-lateral px-3 font-mono text-tinta placeholder:text-apagado"
        />
      </label>
    </div>
  )
}

export function ResultadoRepositorio({ partes }: { partes: Record<string, boolean> }) {
  return (
    <ul className="mt-2 grid gap-1 text-sm" aria-label="Resultado da conferência">
      {Object.entries(partes).map(([parte, ok]) => (
        <li key={parte} className="flex items-center gap-2">
          {ok ? (
            <CircleCheck aria-label="ok" className="size-4 text-menta" />
          ) : (
            <CircleX aria-label="falta" className="size-4 text-alerta" />
          )}
          {ROTULOS_PARTES[parte as keyof typeof ROTULOS_PARTES] ?? parte}
        </li>
      ))}
    </ul>
  )
}
