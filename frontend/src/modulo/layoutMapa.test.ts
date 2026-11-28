import { describe, expect, it } from 'vitest'
import { codigoDoDesafio, layoutMapa } from './layoutMapa'

describe('layoutMapa', () => {
  it('coluna é a profundidade e linha é a ordem na coluna', () => {
    const l = layoutMapa([
      { id: 'D1', depende_de: [] },
      { id: 'D2', depende_de: ['D1'] },
      { id: 'D3', depende_de: [] },
      { id: 'D4', depende_de: ['D2', 'D3'] },
    ])
    expect(l.posicoes).toEqual({
      D1: { coluna: 0, linha: 0 },
      D2: { coluna: 1, linha: 0 },
      D3: { coluna: 0, linha: 1 },
      D4: { coluna: 2, linha: 0 },
    })
    expect(l.colunas).toBe(3)
    expect(l.linhas).toBe(2)
    expect(l.arestas).toEqual([
      ['D1', 'D2'],
      ['D2', 'D4'],
      ['D3', 'D4'],
    ])
  })

  it('ignora dependência que não está no módulo', () => {
    const l = layoutMapa([{ id: 'D1', depende_de: ['fora'] }])
    expect(l.posicoes.D1).toEqual({ coluna: 0, linha: 0 })
    expect(l.arestas).toEqual([])
  })

  it('código curto', () => {
    expect(codigoDoDesafio('nucleo.M01.D3')).toBe('D3')
  })
})
