import { describe, expect, it } from 'vitest'
import { duracao, proximasPartidas, proximoModulo, rotuloStatus, statusDoModulo, totais } from './progresso'
import type { ModuloResumo, Trilha } from './tipos'

function mod(id: string, extra: Partial<ModuloResumo> = {}): ModuloResumo {
  return {
    id,
    titulo: id,
    ordem: 1,
    semana: 'S1',
    duracao_min: 60,
    situacao: 'liberado',
    liberado_em: '2027-03-01T12:00:00Z',
    obrigatorios: 4,
    obrigatorios_concluidos: 0,
    concluido: false,
    ...extra,
  }
}

const trilha = (modulos: ModuloResumo[]): Trilha[] => [{ id: 'nucleo', nome: 'Núcleo', descricao: '', modulos }]

describe('progresso', () => {
  it('o próximo é o primeiro liberado e não concluído', () => {
    const t = trilha([
      mod('nucleo.M01', { concluido: true }),
      mod('nucleo.M02', { situacao: 'fechado' }),
      mod('nucleo.M03'),
    ])
    expect(proximoModulo(t)?.id).toBe('nucleo.M03')
    expect(proximoModulo(trilha([mod('nucleo.M01', { situacao: 'agendado' })]))).toBeNull()
  })

  it('próximas partidas em ordem de data', () => {
    const t = trilha([
      mod('nucleo.M03', { situacao: 'agendado', liberado_em: '2027-03-20T12:00:00Z' }),
      mod('nucleo.M02', { situacao: 'agendado', liberado_em: '2027-03-10T12:00:00Z' }),
      mod('nucleo.M01'),
    ])
    expect(proximasPartidas(t).map((m) => m.id)).toEqual(['nucleo.M02', 'nucleo.M03'])
  })

  it('soma os totais', () => {
    const t = trilha([mod('a', { obrigatorios_concluidos: 4, concluido: true }), mod('b', { obrigatorios_concluidos: 1 })])
    expect(totais(t)).toEqual({ desafios: 8, desafiosConcluidos: 5, modulos: 2, modulosConcluidos: 1 })
  })

  it('status e rótulo', () => {
    expect(statusDoModulo(mod('a', { obrigatorios_concluidos: 1 }))).toBe('andamento')
    expect(statusDoModulo(mod('a', { situacao: 'fechado', liberado_em: null }))).toBe('fechado')
    expect(rotuloStatus(mod('a', { situacao: 'agendado', liberado_em: '2027-03-10T12:00:00Z' }))).toBe('Abre em 10/03')
  })

  it('formata a duração', () => {
    expect(duracao(45)).toBe('45 min')
    expect(duracao(60)).toBe('1 h')
    expect(duracao(90)).toBe('1 h 30 min')
  })
})
