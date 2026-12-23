import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Mural } from './Mural'

describe('Mural', () => {
  it('mostra os avisos que a API devolveu', async () => {
    const buscar = () => Promise.resolve([{ id: 1, titulo: 'Reunião', texto: 'Quinta, 19h' }])
    render(<Mural buscar={buscar} />)
    expect(await screen.findByRole('heading', { name: 'Reunião' })).toBeInTheDocument()
  })

  it('avisa quando a API falha', async () => {
    render(<Mural buscar={() => Promise.reject(new Error('fora do ar'))} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Não deu para carregar')
  })
})
