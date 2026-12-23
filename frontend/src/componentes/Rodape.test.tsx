import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Rodape } from './Rodape'

describe('Rodape', () => {
  it('mostra a ITA Jr e a equipe com os cargos, sem links', () => {
    render(<Rodape />)
    expect(screen.getByText('ITA Jr')).toBeInTheDocument()
    expect(screen.getByText('Lhalho').closest('li')).toHaveTextContent('Lhalho · Tech Lead')
    expect(screen.getByText('Peter Pan').closest('li')).toHaveTextContent('Peter Pan · Diretor')
    for (const gerente of ['Ecstasy', 'Sheldon', 'Artificial'])
      expect(screen.getByText(gerente).closest('li')).toHaveTextContent(`${gerente} · Gerente`)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('no celular, a lista da equipe abre e fecha', async () => {
    render(<Rodape />)
    const botao = screen.getByRole('button', { name: 'Equipe da trilha' })
    expect(botao).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(botao)
    expect(botao).toHaveAttribute('aria-expanded', 'true')
  })
})
