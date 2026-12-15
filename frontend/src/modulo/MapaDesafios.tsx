import { Check, Lock } from 'lucide-react'
import type { DesafioNoMapa, EstadoDesafio } from '../lib/tipos'
import { codigoDoDesafio, layoutMapa } from './layoutMapa'
import { TIPOS } from './tiposDesafio'

const ROTULO_ESTADO: Record<EstadoDesafio, string> = {
  concluido: 'Concluído',
  disponivel: 'Disponível',
  bloqueado: 'Bloqueado',
}

const LARGURA = 208
const ALTURA = 92
const ESPACO_X = 56
const ESPACO_Y = 20

/**
 * O mapa de desafios do módulo: cartões ligados por trilhos, como estações.
 * Os trilhos saem do desafio anterior e chegam no que depende dele.
 */
export function MapaDesafios({
  desafios,
  cor,
  selecionado,
  aoSelecionar,
}: {
  desafios: DesafioNoMapa[]
  cor: string
  selecionado?: string
  aoSelecionar: (id: string) => void
}) {
  const l = layoutMapa(desafios.map((d) => d.desafio))
  const estado = Object.fromEntries(desafios.map((d) => [d.desafio.id, d.estado]))
  const largura = l.colunas * LARGURA + (l.colunas - 1) * ESPACO_X
  const altura = l.linhas * ALTURA + (l.linhas - 1) * ESPACO_Y
  const x = (id: string) => l.posicoes[id].coluna * (LARGURA + ESPACO_X)
  const y = (id: string) => l.posicoes[id].linha * (ALTURA + ESPACO_Y)

  return (
    // overflow-x-auto também corta na vertical: a folga (compensada pela margem negativa)
    // deixa o anel do cartão escolhido e a subida do hover à mostra.
    <div className="-mx-2 -mt-2 overflow-x-auto p-2">
      <div className="relative" style={{ width: largura, height: altura }}>
        <svg aria-hidden className="absolute inset-0 overflow-visible" width={largura} height={altura}>
          {l.arestas.map(([de, para]) => {
            const x1 = x(de) + LARGURA
            const y1 = y(de) + ALTURA / 2
            const x2 = x(para)
            const y2 = y(para) + ALTURA / 2
            const meio = x1 + ESPACO_X / 2
            // Reto, dobra a 45° perto do meio do vão e segue reto: o desenho de um mapa de metrô.
            const dy = y2 - y1
            const curva = Math.min(Math.abs(dy), ESPACO_X / 2)
            const d =
              dy === 0
                ? `M${x1} ${y1} H${x2}`
                : `M${x1} ${y1} H${meio - curva / 2} L${meio + curva / 2} ${y1 + Math.sign(dy) * curva} V${y2} H${x2}`
            const feito = estado[de] === 'concluido'
            return (
              <path
                key={`${de}-${para}`}
                d={d}
                fill="none"
                stroke={feito ? cor : 'var(--color-linha-2)'}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )
          })}
        </svg>
        {desafios.map(({ desafio: d, estado: e }) => {
          const { Icone } = TIPOS[d.tipo]
          const ativo = d.id === selecionado
          const bloqueado = e === 'bloqueado'
          const corBorda = e === 'concluido' ? 'var(--color-menta)' : bloqueado ? 'var(--color-linha-2)' : cor
          return (
            <button
              key={d.id}
              type="button"
              disabled={bloqueado}
              aria-pressed={ativo}
              onClick={() => aoSelecionar(d.id)}
              className={`absolute flex flex-col gap-1 rounded-2xl border-2 p-3 text-left transition duration-200 ease-saida ${
                bloqueado ? 'cursor-not-allowed bg-cartao-2 opacity-70' : 'bg-cartao hover:-translate-y-0.5'
              } ${ativo ? 'ring-2 ring-white ring-offset-2 ring-offset-fundo' : ''}`}
              style={{ left: x(d.id), top: y(d.id), width: LARGURA, height: ALTURA, borderColor: corBorda }}
            >
              <span className="flex items-center gap-2 text-[12.5px] text-suave">
                <span
                  className="grid size-6 place-items-center rounded-md"
                  style={{ background: `color-mix(in srgb, ${corBorda} 22%, transparent)`, color: corBorda }}
                >
                  {e === 'concluido' ? (
                    <Check aria-hidden className="size-3.5" />
                  ) : bloqueado ? (
                    <Lock aria-hidden className="size-3.5" />
                  ) : (
                    <Icone aria-hidden className="size-3.5" />
                  )}
                </span>
                <span className="font-mono">{codigoDoDesafio(d.id)}</span>
                <span className="ml-auto">{ROTULO_ESTADO[e]}</span>
              </span>
              <span className="line-clamp-2 text-[14.5px] leading-snug font-semibold">
                {d.titulo ?? TIPOS[d.tipo].nome}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
