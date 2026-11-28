import { Link } from 'react-router'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import type { ModuloResumo } from '../lib/tipos'

const PASSO = 72
const Y = 34

/**
 * A trilha como uma linha de metrô: cada módulo é uma estação, e cada trecho tem a cor da área.
 * Estação cheia = concluída; com anel = liberada; apagada = ainda fechada.
 */
export function LinhaDaTrilha({ modulos, atual }: { modulos: ModuloResumo[]; atual?: string }) {
  if (!modulos.length) return null
  const largura = Math.max(PASSO * (modulos.length - 1) + 48, 240)

  return (
    <div className="-mx-2 overflow-x-auto px-2 pb-1">
      <svg
        viewBox={`0 0 ${largura} 72`}
        width={largura}
        height={72}
        role="img"
        aria-label={`Linha da trilha: ${modulos.filter((m) => m.concluido).length} de ${modulos.length} módulos concluídos`}
        className="block overflow-visible"
      >
        {modulos.slice(1).map((m, i) => {
          const x1 = 24 + i * PASSO
          const fechado = m.situacao !== 'liberado'
          return (
            <line
              key={m.id}
              x1={x1}
              x2={x1 + PASSO}
              y1={Y}
              y2={Y}
              stroke={AREAS[areaDoModulo(m.id)].cor}
              strokeOpacity={fechado ? 0.35 : 1}
              strokeWidth={8}
              strokeLinecap="round"
            />
          )
        })}
        {modulos.map((m, i) => {
          const x = 24 + i * PASSO
          const cor = AREAS[areaDoModulo(m.id)].cor
          const liberado = m.situacao === 'liberado'
          const estacao = (
            <g>
              <rect
                x={x - 11}
                y={Y - 11}
                width={22}
                height={22}
                rx={7}
                fill={m.concluido ? cor : 'var(--color-fundo)'}
                stroke={cor}
                strokeOpacity={liberado || m.concluido ? 1 : 0.4}
                strokeWidth={4}
              />
              <text
                x={x}
                y={Y + 30}
                textAnchor="middle"
                className={`font-mono text-[12px] ${m.id === atual ? 'fill-white font-semibold' : 'fill-apagado'}`}
              >
                {codigoDoModulo(m.id)}
              </text>
            </g>
          )
          return liberado ? (
            <Link key={m.id} to={`/modulos/${m.id}`} aria-label={`${codigoDoModulo(m.id)} ${m.titulo}`}>
              {estacao}
            </Link>
          ) : (
            <g key={m.id}>{estacao}</g>
          )
        })}
      </svg>
    </div>
  )
}
