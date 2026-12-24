import { useState } from 'react'
import { Link } from 'react-router'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import { useMovimento } from '../lib/movimento'
import { duracao, rotuloStatus } from '../lib/progresso'
import type { ModuloResumo } from '../lib/tipos'

// Coordenadas do desenho (viewBox). Na tela, o SVG estica para a largura do cartão.
const LARGURA = 1000
const X0 = 40
const X1 = 890 // a curva da volta passa daqui até ~960
const Y_CIMA = 80
const Y_BAIXO = 215
// Até 10 estações por fileira; com mais, a linha volta por baixo. Hoje a maior trilha tem 20
// paradas (18 módulos e 2 entregáveis). Passando de 20, as estações só ficam mais juntas.
const MAX_POR_FILEIRA = 10
// Numa fileira só, com poucos módulos, as estações não se espalham até as pontas.
const PASSO_MAX = 110

const entregavel = (id: string) => codigoDoModulo(id).startsWith('E')

/** Onde fica cada estação. Em duas fileiras, a de cima vai até X1 e a de baixo volta. */
function posicoes(n: number): { pontos: [number, number][]; altura: number } {
  if (n > MAX_POR_FILEIRA) {
    const porFileira = Math.ceil(n / 2)
    const passo = (X1 - X0) / (porFileira - 1)
    const pontos = Array.from({ length: n }, (_, i): [number, number] =>
      i < porFileira ? [X0 + i * passo, Y_CIMA] : [X1 - (i - porFileira) * passo, Y_BAIXO],
    )
    return { pontos, altura: 280 }
  }
  // Uma fileira só: passo limitado e a linha centralizada no desenho.
  const passo = n > 1 ? Math.min((LARGURA - 2 * X0) / (n - 1), PASSO_MAX) : 0
  const inicio = (LARGURA - passo * (n - 1)) / 2
  return { pontos: Array.from({ length: n }, (_, i): [number, number] => [inicio + i * passo, Y_CIMA]), altura: 150 }
}

/** Trecho entre duas estações: reto, ou a curva da volta quando muda de fileira. */
function trecho([ax, ay]: [number, number], [bx, by]: [number, number]): string {
  return ay === by ? `L${bx} ${by}` : `C${ax + 90} ${ay} ${bx + 90} ${by} ${bx} ${by}`
}

/**
 * A trilha como uma linha de metrô. Cada módulo é uma estação e cada trecho tem a cor da área.
 * Cheia = concluída; branca com anel = a atual; com anel = liberada; apagada = ainda fechada.
 * Entregáveis são estações compridas. Passar o mouse (ou o foco) mostra o resumo do módulo.
 */
export function MapaDaLinha({ modulos, atual }: { modulos: ModuloResumo[]; atual?: string }) {
  const [foco, setFoco] = useState<number | null>(null)
  const movimento = useMovimento()
  if (!modulos.length) return null

  const { pontos, altura } = posicoes(modulos.length)
  const iAtual = modulos.findIndex((m) => m.id === atual)
  const caminhoAte = (fim: number) =>
    `M${pontos[0][0]} ${pontos[0][1]} ` + pontos.slice(1, fim + 1).map((p, i) => trecho(pontos[i], p)).join(' ')
  const pct = ([x, y]: [number, number]) => ({ left: `${(x / LARGURA) * 100}%`, top: `${(y / altura) * 100}%` })
  const concluidos = modulos.filter((m) => m.concluido).length

  return (
    <div>
      {/* Em telas menores a linha rola de lado (e o rolamento corta o que vaza: o balão abre para dentro).
          Do lg para cima ela cabe no cartão. */}
      <div className={`-mx-2 overflow-x-auto px-2 pt-2 lg:overflow-visible ${altura < 200 ? 'pb-28 lg:pb-0' : ''}`}>
        <div className="relative min-w-[600px] lg:min-w-0">
          <svg
            viewBox={`0 0 ${LARGURA} ${altura}`}
            role="img"
            aria-label={`Mapa da linha: ${concluidos} de ${modulos.length} módulos concluídos`}
            className="block h-auto w-full overflow-visible"
          >
            <g fill="none" strokeWidth={9} strokeLinecap="round">
              {modulos.slice(1).map((m, i) => (
                <path
                  key={m.id}
                  d={`M${pontos[i][0]} ${pontos[i][1]} ${trecho(pontos[i], pontos[i + 1])}`}
                  stroke={AREAS[areaDoModulo(m.id)].cor}
                  strokeOpacity={m.situacao === 'liberado' || m.concluido ? 1 : 0.28}
                />
              ))}
            </g>

            {movimento && iAtual >= 0 && (
              <circle
                cx={pontos[iAtual][0]}
                cy={pontos[iAtual][1]}
                r={13}
                fill={AREAS[areaDoModulo(modulos[iAtual].id)].cor}
                style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: 'pulso 2.4s ease-in-out infinite' }}
              />
            )}
            {movimento && iAtual > 0 && (
              <circle r={4.5} fill="#fff">
                <animateMotion dur={`${Math.min(1 + iAtual * 0.3, 4)}s`} repeatCount="indefinite" path={caminhoAte(iAtual)} />
              </circle>
            )}

            {modulos.map((m, i) => {
              const [x, y] = pontos[i]
              const cor = AREAS[areaDoModulo(m.id)].cor
              const eAtual = i === iAtual
              const aberto = m.situacao === 'liberado' || m.concluido
              if (entregavel(m.id)) {
                return (
                  <rect
                    key={m.id}
                    x={x - 18}
                    y={y - 11}
                    width={36}
                    height={22}
                    rx={11}
                    fill={m.concluido ? '#fff' : 'var(--color-fundo)'}
                    stroke={m.concluido ? 'var(--color-fundo)' : eAtual ? '#fff' : aberto ? cor : '#ffffff55'}
                    strokeWidth={eAtual ? 4 : 3}
                  />
                )
              }
              const r = eAtual ? 12 : aberto ? 9 : 8
              return (
                <circle
                  key={m.id}
                  cx={x}
                  cy={y}
                  r={r}
                  fill={eAtual ? '#fff' : m.concluido ? cor : 'var(--color-fundo)'}
                  stroke={eAtual ? cor : m.concluido ? 'var(--color-fundo)' : aberto ? cor : '#ffffff55'}
                  strokeWidth={eAtual ? 5 : 3}
                />
              )
            })}
          </svg>

          {modulos.map((m, i) => {
            const embaixo = pontos[i][1] === Y_BAIXO
            const rotulo = (
              <span
                className={`absolute left-1/2 -translate-x-1/2 font-mono text-[13px] whitespace-nowrap ${
                  embaixo ? 'top-[calc(50%+18px)]' : 'bottom-[calc(50%+16px)]'
                } ${i === iAtual ? 'font-bold text-white' : m.situacao === 'liberado' || m.concluido ? 'text-suave' : 'text-apagado'}`}
              >
                {codigoDoModulo(m.id)}
              </span>
            )
            const comum = {
              className: 'absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-full',
              style: pct(pontos[i]),
              onMouseEnter: () => setFoco(i),
              onMouseLeave: () => setFoco((f) => (f === i ? null : f)),
            }
            return m.situacao === 'liberado' ? (
              <Link
                key={m.id}
                to={`/modulos/${m.id}`}
                aria-label={`${codigoDoModulo(m.id)}: ${m.titulo}`}
                onFocus={() => setFoco(i)}
                onBlur={() => setFoco((f) => (f === i ? null : f))}
                {...comum}
              >
                {rotulo}
              </Link>
            ) : (
              <span key={m.id} aria-hidden {...comum}>
                {rotulo}
              </span>
            )
          })}

          {foco !== null && <Balao m={modulos[foco]} ponto={pontos[foco]} altura={altura} />}
        </div>
      </div>
    </div>
  )
}

function Balao({ m, ponto, altura }: { m: ModuloResumo; ponto: [number, number]; altura: number }) {
  const area = AREAS[areaDoModulo(m.id)]
  const fracao = ponto[0] / LARGURA
  // Perto das bordas, o balão abre para dentro para não sair do cartão.
  const desloca = fracao < 0.15 ? '-12%' : fracao > 0.85 ? '-88%' : '-50%'
  // Fileira de cima: o balão desce, sobre o espaço entre as fileiras. Fileira de baixo: sobe.
  const vertical = ponto[1] === Y_CIMA ? '24px' : 'calc(-100% - 24px)'
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-56 rounded-xl bg-tinta px-3 py-2.5 text-fundo shadow-[0_16px_30px_-12px_#000c]"
      style={{
        left: `${fracao * 100}%`,
        top: `${(ponto[1] / altura) * 100}%`,
        transform: `translate(${desloca}, ${vertical})`,
      }}
    >
      <div className="flex items-center gap-2">
        <span className="rounded-[5px] px-1.5 font-mono text-xs font-bold" style={{ background: area.cor }}>
          {codigoDoModulo(m.id)}
        </span>
        <span className="text-xs text-[#4b4a72]">{area.nome}</span>
      </div>
      <p className="mt-1.5 font-display text-[15px] leading-tight font-semibold">{m.titulo}</p>
      <p className="mt-1 text-[12.5px] text-[#4b4a72]">
        {m.semana} · {duracao(m.duracao_min)} · {m.obrigatorios_concluidos} de {m.obrigatorios} desafios
      </p>
      <p className="mt-1 text-[12.5px] font-semibold">{rotuloStatus(m)}</p>
    </div>
  )
}

/** Legenda das áreas com quantos módulos de cada uma já foram concluídos. */
export function LegendaAreas({ modulos }: { modulos: ModuloResumo[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-suave">
      {Object.entries(AREAS).map(([chave, a]) => {
        const daArea = modulos.filter((m) => areaDoModulo(m.id) === chave)
        if (!daArea.length) return null
        return (
          <li key={chave} className="inline-flex items-center gap-2 whitespace-nowrap">
            <i aria-hidden className="h-1.5 w-4 rounded-[3px]" style={{ background: a.cor }} />
            {a.nome}
            <b className="font-semibold text-tinta">
              {daArea.filter((m) => m.concluido).length}/{daArea.length}
            </b>
          </li>
        )
      })}
      <li className="inline-flex items-center gap-2 whitespace-nowrap">
        <i aria-hidden className="h-2.5 w-4 rounded-full bg-white" /> Entregável
      </li>
    </ul>
  )
}
