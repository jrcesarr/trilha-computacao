import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../lib/api'
import { paraCampoDataHora } from '../lib/tl'
import type { ModuloTL, Perfil } from '../lib/tipos'
import { renderizar } from '../testes/renderizar'
import { PainelTL } from './PainelTL'

vi.mock('../lib/api', () => ({
  api: { eu: vi.fn(), tl: { turma: vi.fn(), modulos: vi.fn(), definirLiberacao: vi.fn() } },
}))

const TL: Perfil = { id: 'u1', nome: 'Cesinha', github: 'cesinha', papel: 'tl', criado_em: '2027-03-01T12:00:00Z' }

function modulo(extra: Partial<ModuloTL> = {}): ModuloTL {
  return {
    id: 'nucleo.M01',
    titulo: 'Ambiente e terminal',
    situacao: 'fechado',
    liberado_em: null,
    concluiram: 0,
    desafios: [
      { id: 'nucleo.M01.D1', titulo: 'Chegar até a pasta certa', obrigatorio: true, tentaram: 4, concluiram: 3, media_tentativas: 3.5, usaram_dica: 0 },
    ],
    ...extra,
  }
}

beforeEach(() => {
  vi.mocked(api.eu).mockResolvedValue(TL)
  vi.mocked(api.tl.turma).mockResolvedValue({ bixos: 21, monitores: 2 })
  vi.mocked(api.tl.definirLiberacao).mockResolvedValue(modulo())
})

describe('PainelTL', () => {
  it('bixo vê um aviso em vez do painel', async () => {
    vi.mocked(api.eu).mockResolvedValue({ ...TL, papel: 'bixo' })
    renderizar(<PainelTL />)
    expect(await screen.findByText('Só para a gestão da trilha')).toBeInTheDocument()
    expect(api.tl.modulos).not.toHaveBeenCalled()
  })

  it.each(['gerente', 'diretor'] as const)('%s vê o andamento, mas não libera nem fecha', async (papel) => {
    vi.mocked(api.eu).mockResolvedValue({ ...TL, papel })
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo({ concluiram: 12 })])
    renderizar(<PainelTL />)
    expect(await screen.findByText('12 de 21 bixos concluíram')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Painel da turma' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Liberar agora' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /gendar|Fechar/ })).not.toBeInTheDocument()
  })

  it('libera agora', async () => {
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo()])
    renderizar(<PainelTL />)
    await userEvent.click(await screen.findByRole('button', { name: 'Liberar agora' }))
    expect(api.tl.definirLiberacao).toHaveBeenCalledWith('nucleo.M01', 'agora')
  })

  it('módulo liberado não oferece agendar', async () => {
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo({ situacao: 'liberado', liberado_em: '2027-03-01T11:00:00Z' })])
    renderizar(<PainelTL />)
    expect(await screen.findByRole('button', { name: 'Fechar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /gendar/ })).not.toBeInTheDocument()
  })

  it('reagendar começa na data já marcada', async () => {
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo({ situacao: 'agendado', liberado_em: '2099-03-10T11:00:00Z' })])
    renderizar(<PainelTL />)
    await userEvent.click(await screen.findByRole('button', { name: 'Reagendar' }))
    expect(screen.getByLabelText(/Data e hora para abrir/)).toHaveValue(paraCampoDataHora(new Date('2099-03-10T11:00:00Z')))
  })

  it('falha ao carregar o perfil não vira aviso de permissão', async () => {
    vi.mocked(api.eu).mockRejectedValue(new Error('sem conexão'))
    renderizar(<PainelTL />)
    expect(await screen.findByText('sem conexão')).toBeInTheDocument()
    expect(screen.queryByText('Só para a gestão da trilha')).not.toBeInTheDocument()
  })

  it('fechar pede confirmação', async () => {
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo({ situacao: 'liberado', liberado_em: '2027-03-01T11:00:00Z' })])
    renderizar(<PainelTL />)
    await userEvent.click(await screen.findByRole('button', { name: 'Fechar' }))
    expect(api.tl.definirLiberacao).not.toHaveBeenCalled()
    expect(screen.getByText('Os bixos deixam de ver o módulo.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(api.tl.definirLiberacao).toHaveBeenCalledWith('nucleo.M01', null)
  })

  it('agenda com a data escolhida', async () => {
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo()])
    renderizar(<PainelTL />)
    await userEvent.click(await screen.findByRole('button', { name: 'Agendar' }))
    const campo = screen.getByLabelText(/Data e hora para abrir/)
    await userEvent.clear(campo)
    await userEvent.type(campo, '2099-03-10T08:00')
    await userEvent.click(screen.getByRole('button', { name: 'Agendar' }))
    expect(api.tl.definirLiberacao).toHaveBeenCalledWith('nucleo.M01', new Date('2099-03-10T08:00').toISOString())
  })

  it('mostra onde a turma trava', async () => {
    vi.mocked(api.tl.modulos).mockResolvedValue([modulo({ concluiram: 12 })])
    renderizar(<PainelTL />)
    expect(await screen.findByText('12 de 21 bixos concluíram')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ver desafios' }))
    const linha = within(screen.getByRole('table')).getByText('Chegar até a pasta certa').closest('tr')!
    expect(within(linha).getByText('3,5')).toHaveClass('text-alerta')
  })
})
