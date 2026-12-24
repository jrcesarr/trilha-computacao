import { describe, expect, it } from 'vitest'
import { nivel, semanaAtual } from './atividade'
import type { Atividade } from './tipos'

function atividade(): Atividade {
  const dias = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(Date.UTC(2027, 2, 1 + i)) // 01/03/2027 é segunda
    return { data: d.toISOString().slice(0, 10), tentativas: i % 3, concluidos: i >= 35 ? 1 : 0 }
  })
  return {
    hoje: '2027-04-07',
    dias,
    concluidos: 7,
    media_tentativas: 1.5,
    dicas_abertas: 0,
    dias_seguidos: 2,
    melhor_sequencia: 2,
  }
}

describe('atividade', () => {
  it('a semana atual são os últimos 7 dias, de segunda a domingo', () => {
    const s = semanaAtual(atividade())
    expect(s.inicio).toBe('2027-04-05')
    expect(s.dias).toHaveLength(7)
    expect(s.concluidos).toBe(7)
  })

  it('nível do mapa de calor', () => {
    expect([0, 1, 2, 3, 5, 6, 20].map(nivel)).toEqual([0, 1, 1, 2, 2, 3, 3])
  })
})
