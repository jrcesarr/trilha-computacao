// D5: teste que o botão mostra "Favoritado" depois do clique.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { CartaoItem } from './CartaoItem'

describe('CartaoItem', () => {
  it('mostra o nome e o preço', () => {
    render(<CartaoItem nome="Caneta" preco={2.5} />)
    expect(screen.getByRole('heading', { name: 'Caneta' })).toBeInTheDocument()
    expect(screen.getByText('R$ 2.50')).toBeInTheDocument()
  })

  // Escreva aqui o teste do clique no botão.
})
