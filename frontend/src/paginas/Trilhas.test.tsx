import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { api } from '../lib/api'
import type { Modulo, Trilha } from '../lib/tipos'
import { renderizar } from '../testes/renderizar'
import { Trilhas } from './Trilhas'

vi.mock('../lib/api', () => ({ api: { trilhas: vi.fn(), modulo: vi.fn() } }))

const TRILHAS: Trilha[] = [
  {
    id: 'nucleo',
    nome: 'Núcleo',
    descricao: 'A trilha principal.',
    modulos: [
      {
        id: 'nucleo.M01',
        titulo: 'Ambiente e terminal',
        ordem: 1,
        semana: '1º bim · S4',
        duracao_min: 60,
        situacao: 'liberado',
        liberado_em: '2027-03-01T12:00:00Z',
        obrigatorios: 7,
        obrigatorios_concluidos: 2,
        concluido: false,
      },
      {
        id: 'nucleo.M02',
        titulo: 'Git e GitHub',
        ordem: 2,
        semana: '1º bim · S5',
        duracao_min: 90,
        situacao: 'fechado',
        liberado_em: null,
        obrigatorios: 5,
        obrigatorios_concluidos: 0,
        concluido: false,
      },
    ],
  },
]

describe('Trilhas', () => {
  it('módulo liberado é link, fechado não', async () => {
    vi.mocked(api.trilhas).mockResolvedValue(TRILHAS)
    renderizar(<Trilhas />)

    const m01 = await screen.findByRole('link', { name: /Ambiente e terminal/ })
    expect(m01).toHaveAttribute('href', '/modulos/nucleo.M01')
    expect(screen.getByText('Em andamento')).toBeInTheDocument()

    expect(screen.getByText('Git e GitHub').closest('a')).toBeNull()
    expect(screen.getByText('Ainda fechado')).toBeInTheDocument()
  })

  it('o módulo em andamento mostra os desafios', async () => {
    vi.mocked(api.trilhas).mockResolvedValue(TRILHAS)
    vi.mocked(api.modulo).mockResolvedValue({
      id: 'nucleo.M01',
      desafios: [
        { estado: 'concluido', tentativas: 1, desafio: { id: 'nucleo.M01.D1' } },
        { estado: 'disponivel', tentativas: 0, desafio: { id: 'nucleo.M01.D2' } },
      ],
    } as unknown as Modulo)
    renderizar(<Trilhas />)

    const lista = await screen.findByRole('list', { name: 'Desafios do módulo' })
    expect(lista).toHaveTextContent('D1 concluído')
    expect(lista).toHaveTextContent('D2 disponível')
    expect(api.modulo).toHaveBeenCalledWith('nucleo.M01')
  })

  it('abre a trilha do módulo em andamento', async () => {
    const extra: Trilha = {
      id: 'extra',
      nome: 'Extra',
      descricao: 'Uma trilha a mais.',
      modulos: [{ ...TRILHAS[0].modulos[0], id: 'extra.M01', titulo: 'Grafos', obrigatorios_concluidos: 1 }],
    }
    const nucleoFeito: Trilha = {
      ...TRILHAS[0],
      modulos: TRILHAS[0].modulos.map((m) => ({ ...m, concluido: true, obrigatorios_concluidos: m.obrigatorios })),
    }
    vi.mocked(api.trilhas).mockResolvedValue([nucleoFeito, extra])
    vi.mocked(api.modulo).mockResolvedValue({ id: 'extra.M01', desafios: [] } as unknown as Modulo)
    renderizar(<Trilhas />)

    expect(await screen.findByRole('heading', { name: 'Extra' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Extra' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText('Ambiente e terminal')).toBeNull()
  })
})
