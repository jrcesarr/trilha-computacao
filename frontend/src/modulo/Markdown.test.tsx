import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Termo } from '../lib/tipos'
import { Markdown } from './Markdown'
import { rotuloNoTexto, trocarTermos } from './textoDoModulo'

const PATH: Termo = {
  id: 'path',
  termo: 'PATH',
  frase: 'A lista de pastas onde o sistema procura programas.',
  analogia: 'Uma agenda de endereços.',
  confunde_com: [],
  modulo: 'nucleo.M01',
}

describe('trocarTermos', () => {
  it('aceita o texto depois da barra', () => {
    expect(trocarTermos('vários [[commit|commits]]', {})).toBe('vários [commits](#termo-commit)')
  })

  it('põe o nome em minúscula no meio da frase, menos siglas e nomes próprios', () => {
    expect(rotuloNoTexto('Caminho absoluto')).toBe('caminho absoluto')
    expect(rotuloNoTexto('PATH')).toBe('PATH')
    expect(rotuloNoTexto('Pull Request')).toBe('Pull Request')
    expect(rotuloNoTexto('.env')).toBe('.env')
  })

  it('usa o nome do verbete e cai no id quando não acha', () => {
    expect(trocarTermos('o [[path]] e o [[env]]', { path: 'PATH' })).toBe(
      'o [PATH](#termo-path) e o [env](#termo-env)',
    )
  })
})

describe('Markdown', () => {
  it('mostra o verbete ao clicar no termo', async () => {
    render(<Markdown texto="Procura nas pastas do [[path]]." termos={[PATH]} />)
    expect(screen.queryByRole('note')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'PATH' }))
    expect(screen.getByRole('note')).toHaveTextContent('A lista de pastas')
  })

  it('transforma :::atencao numa caixa', () => {
    render(<Markdown texto={':::atencao\nO rm não manda para a lixeira.\n:::'} />)
    expect(screen.getByRole('complementary', { name: 'Atenção' })).toHaveTextContent('O rm não manda')
  })

  it('não interpreta HTML do texto', () => {
    const { container } = render(<Markdown texto={'<img src=x onerror="alert(1)">'} />)
    expect(container.querySelector('img')).toBeNull()
  })
})
