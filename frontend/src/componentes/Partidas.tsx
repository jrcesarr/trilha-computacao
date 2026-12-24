import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useMovimento } from '../lib/movimento'
import { montarPartidas } from '../lib/partidas'
import type { Modulo, ModuloResumo } from '../lib/tipos'

const SIMBOLOS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const DURACAO_MS = 900

/**
 * Texto de letreiro de estação: as letras giram por um instante e param no texto certo,
 * da esquerda para a direita. Leitores de tela recebem só o texto final.
 */
/** Troca as letras ainda não "paradas" por símbolos sorteados. `t` vai de 0 (tudo girando) a 1 (texto certo). */
function embaralhar(texto: string, t: number): string {
  return [...texto]
    .map((c, i) => (c === ' ' || i / texto.length < t ? c : SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)]))
    .join('')
}

export function Letreiro({ texto, className }: { texto: string; className?: string }) {
  const movimento = useMovimento()
  // Enquanto gira, guarda o texto embaralhado; parado, mostra o texto certo.
  const [girando, setGirando] = useState<string | null>(() => (movimento ? embaralhar(texto, 0) : null))

  useEffect(() => {
    if (!movimento) return
    const inicio = performance.now()
    const id = window.setInterval(() => {
      const t = (performance.now() - inicio) / DURACAO_MS
      if (t >= 1) {
        window.clearInterval(id)
        setGirando(null)
      } else setGirando(embaralhar(texto, t))
    }, 45)
    return () => window.clearInterval(id)
  }, [texto, movimento])

  return (
    <span className={className}>
      <span aria-hidden>{movimento && girando !== null ? girando : texto}</span>
      <span className="sr-only">{texto}</span>
    </span>
  )
}

/** O painel de partidas da estação: o que dá para fazer agora e o que abre em breve. */
export function Partidas({
  modulos,
  atual,
  carregando = false,
}: {
  modulos: ModuloResumo[]
  atual?: Modulo
  /** Enquanto os desafios do módulo atual chegam: sem isso o painel montaria, cresceria e giraria duas vezes. */
  carregando?: boolean
}) {
  const linhas = montarPartidas(modulos, atual)
  return (
    <section className="rounded-[20px] border border-white/10 bg-[#080a24] p-[18px] pb-2" aria-labelledby="partidas">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="partidas" className="flex items-center gap-2.5 text-xl font-bold">
          <i aria-hidden className="size-2.5 rounded-full motion-safe:animate-pulse bg-dados" />
          Próximas partidas
        </h2>
        <span className="font-mono text-[12.5px] text-apagado">disponíveis agora</span>
      </div>
      {carregando ? (
        <div role="status" className="grid gap-2 pb-2.5">
          <span className="sr-only">Carregando as partidas</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-white/5" />
          ))}
        </div>
      ) : linhas.length ? (
        <>
          <div
            aria-hidden
            className="grid grid-cols-[62px_minmax(0,1fr)_auto] gap-3.5 px-2 pb-2 font-mono text-[11.5px] tracking-[0.1em] text-apagado uppercase"
          >
            <span>Linha</span>
            <span>Destino</span>
            <span>Status</span>
          </div>
          <ul>
            {linhas.map((l) => (
              <li key={l.chave}>
                <Link
                  to={l.para}
                  className="grid grid-cols-[62px_minmax(0,1fr)_auto] items-center gap-3.5 rounded border-t border-white/[0.08] px-2 py-3 hover:bg-white/[0.04]"
                >
                  <span
                    className="rounded-md py-1 text-center font-mono text-[13.5px] font-bold text-fundo"
                    style={{ background: l.cor }}
                  >
                    {l.codigo}
                  </span>
                  <span className="min-w-0">
                    <Letreiro
                      texto={l.destino.toUpperCase()}
                      className="block truncate font-mono text-[15px] font-medium tracking-[0.04em] text-dados"
                    />
                    <span className="text-[12.5px] text-apagado">{l.detalhe}</span>
                  </span>
                  <Letreiro
                    texto={l.status.toUpperCase()}
                    className={`font-mono text-[12.5px] font-semibold tracking-[0.06em] whitespace-nowrap ${l.corStatus}`}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="px-2 pb-3 text-suave">Nada partindo agora. Quando o TL abrir um módulo, ele aparece aqui.</p>
      )}
    </section>
  )
}
