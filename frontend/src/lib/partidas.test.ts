import { describe, expect, it } from 'vitest'
import { montarPartidas } from './partidas'
import type { Desafio, Modulo, ModuloResumo } from './tipos'

function resumo(id: string, extra: Partial<ModuloResumo> = {}): ModuloResumo {
  return {
    id,
    titulo: `Título ${id}`,
    ordem: 1,
    semana: 'S1',
    duracao_min: 60,
    situacao: 'liberado',
    liberado_em: '2027-03-01T12:00:00Z',
    obrigatorios: 3,
    obrigatorios_concluidos: 0,
    concluido: false,
    ...extra,
  }
}

const desafio = (id: string, titulo: string | null): Desafio =>
  ({
    id,
    titulo,
    tipo: 'multipla_escolha',
    obrigatorio: true,
    dificuldade: 'facil',
    depende_de: [],
    enunciado: '',
    tem_dica: false,
    suportado: true,
    multiplas: false,
    alternativas: [],
  }) as Desafio

describe('montarPartidas', () => {
  it('desafios disponíveis, depois módulos abertos e agendados', () => {
    const atual = {
      id: 'nucleo.M05',
      desafios: [
        { estado: 'concluido', tentativas: 1, desafio: desafio('nucleo.M05.D1', 'Feito') },
        { estado: 'disponivel', tentativas: 0, desafio: desafio('nucleo.M05.D2', 'Lista com key') },
        { estado: 'disponivel', tentativas: 0, desafio: desafio('nucleo.M05.D3', null) },
        { estado: 'bloqueado', tentativas: 0, desafio: desafio('nucleo.M05.D4', 'Bloqueado') },
      ],
    } as unknown as Modulo
    const modulos = [
      resumo('nucleo.M05'),
      resumo('nucleo.M06'),
      resumo('nucleo.M04', { concluido: true }),
      resumo('nucleo.M08', { situacao: 'agendado', liberado_em: '2027-04-10T11:00:00Z' }),
      resumo('nucleo.M07', { situacao: 'agendado', liberado_em: '2027-04-09T11:00:00Z' }),
      resumo('nucleo.M09', { situacao: 'fechado', liberado_em: null }),
    ]
    const p = montarPartidas(modulos, atual)
    expect(p.map((l) => l.codigo)).toEqual(['D2', 'D3', 'M06', 'M07', 'M08'])
    expect(p[0].destino).toBe('Lista com key')
    expect(p[1].destino).toBe('Múltipla escolha') // sem título, usa o tipo
    expect(p[0].para).toBe('/modulos/nucleo.M05?desafio=nucleo.M05.D2')
    expect(p[2].status).toBe('Liberado')
    expect(p[3].status).toMatch(/^Abre /)
  })

  it('sem módulo atual, só os módulos', () => {
    expect(montarPartidas([resumo('nucleo.M01', { situacao: 'fechado' })], undefined)).toEqual([])
  })
})
