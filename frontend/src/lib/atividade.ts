import type { Atividade } from './tipos'

/** A semana de hoje (segunda a domingo) dentro da atividade das últimas semanas. */
export function semanaAtual(a: Atividade) {
  const dias = a.dias.slice(-7)
  return {
    inicio: dias[0]?.data,
    dias,
    concluidos: dias.reduce((s, d) => s + d.concluidos, 0),
  }
}

/** Cor do quadradinho do mapa de calor pela quantidade de tentativas no dia. */
export function nivel(tentativas: number): 0 | 1 | 2 | 3 {
  if (tentativas === 0) return 0
  if (tentativas <= 2) return 1
  if (tentativas <= 5) return 2
  return 3
}
