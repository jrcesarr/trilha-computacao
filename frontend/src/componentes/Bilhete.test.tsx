import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Atividade } from '../lib/tipos'
import { Bilhete } from './Bilhete'

const dias = Array.from({ length: 42 }, (_, i) => {
  const d = new Date(Date.UTC(2027, 2, 1 + i))
  // Na última semana: seg e qua com atividade, 2 desafios concluídos.
  const tentativas = i === 35 || i === 37 ? 2 : 0
  return { data: d.toISOString().slice(0, 10), tentativas, concluidos: tentativas ? 1 : 0 }
})
const ATIVIDADE: Atividade = {
  hoje: '2027-04-07',
  dias,
  concluidos: 9,
  media_tentativas: 2,
  dicas_abertas: 1,
  dias_seguidos: 1,
  melhor_sequencia: 3,
}

describe('Bilhete', () => {
  it('fura os dias com atividade e mostra quanto da trilha foi feito', () => {
    render(<Bilhete atividade={ATIVIDADE} feitos={9} total={36} />)
    expect(screen.getByRole('heading', { name: /Bilhete semanal · semana de 05\/04/ })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: '2 de 7 dias com atividade' })).toBeInTheDocument()
    expect(screen.getByText('hoje')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
    expect(screen.getByText('desafios nesta semana')).toBeInTheDocument()
  })
})
