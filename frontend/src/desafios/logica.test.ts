import { describe, expect, it } from 'vitest'
import type { Desafio } from '../lib/tipos'
import { montarResposta, mover, rascunhoInicial } from './logica'

const comum = {
  titulo: null as string | null,
  obrigatorio: true,
  dificuldade: 'facil' as const,
  depende_de: [] as string[],
  enunciado: '',
  tem_dica: false,
  suportado: true,
}

describe('mover', () => {
  it('sobe e desce, e não sai da lista', () => {
    expect(mover(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b'])
    expect(mover(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(mover(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })
})

describe('montarResposta', () => {
  it('associar só fica pronto com todos os pares', () => {
    const d: Desafio = { ...comum, id: 'x', tipo: 'associar', esquerda: ['pwd', 'ls'], direita: ['A', 'B'], direita_repete: false }
    const r = rascunhoInicial(d)
    expect(montarResposta(d, { ...r, pares: { pwd: 'A' } })).toBeNull()
    expect(montarResposta(d, { ...r, pares: { pwd: 'A', ls: 'B' } })).toEqual({ pares: { pwd: 'A', ls: 'B' } })
  })

  it('ordenar começa na ordem em que os blocos vieram', () => {
    const d: Desafio = { ...comum, id: 'x', tipo: 'ordenar', blocos: [{ id: 'b', texto: '' }, { id: 'a', texto: '' }] }
    expect(montarResposta(d, rascunhoInicial(d))).toEqual({ ordem: ['b', 'a'] })
  })

  it('numérica aceita vírgula e recusa texto', () => {
    const d: Desafio = { ...comum, id: 'x', tipo: 'numerica' }
    const r = rascunhoInicial(d)
    expect(montarResposta(d, { ...r, valor: '0,42' })).toEqual({ valor: 0.42 })
    expect(montarResposta(d, { ...r, valor: 'abc' })).toBeNull()
    expect(montarResposta(d, { ...r, valor: ' ' })).toBeNull()
  })

  it('encontre o problema precisa de linha e motivo', () => {
    const d: Desafio = {
      ...comum,
      id: 'x',
      tipo: 'encontre_problema',
      codigo: 'a\nb',
      linguagem: 'python',
      motivo: { multiplas: false, alternativas: [] },
    }
    const r = rascunhoInicial(d)
    expect(montarResposta(d, { ...r, linhas: [1] })).toBeNull()
    expect(montarResposta(d, { ...r, linhas: [1], escolhidas: ['a'] })).toEqual({ linhas: [1], motivo: ['a'] })
  })

  it('encontre o problema sem motivo só precisa das linhas', () => {
    const d: Desafio = { ...comum, id: 'x', tipo: 'encontre_problema', codigo: 'a\nb', linguagem: 'diff', motivo: null }
    expect(montarResposta(d, { ...rascunhoInicial(d), linhas: [2] })).toEqual({ linhas: [2] })
  })

  it('editor só envia os resultados do código que está no editor', () => {
    const d: Desafio = { ...comum, id: 'x', tipo: 'editor_codigo', linguagem: 'html', codigo_inicial: '<p>', codigo_testes: '', pagina: null }
    const r = rascunhoInicial(d)
    expect(r.codigo).toBe('<p>')
    expect(rascunhoInicial(d, '<b>').codigo).toBe('<b>')
    expect(montarResposta(d, r)).toBeNull()
    const resultados = [{ nome: 't', passou: true }]
    const testado = { ...r, testado: { codigo: '<p>', execucao: { resultados, console: [] } } }
    expect(montarResposta(d, testado)).toEqual({ codigo: '<p>', resultados })
    expect(montarResposta(d, { ...testado, codigo: '<p>!' })).toBeNull()
    // Com algum teste falhando, nem envia: rodar de novo é de graça.
    const falhou = { codigo: '<p>', execucao: { resultados: [...resultados, { nome: 'u', passou: false }], console: [] } }
    expect(montarResposta(d, { ...r, testado: falhou })).toBeNull()
  })

  it('tipo ainda não suportado nunca fica pronto', () => {
    const d: Desafio = { ...comum, id: 'x', tipo: 'numerica', suportado: false }
    expect(montarResposta(d, { ...rascunhoInicial(d), valor: '1' })).toBeNull()
  })

  it('simulador de terminal fica pronto quando todos os passos têm comando', () => {
    const passo = { objetivo: '', prompt: '$', aceita: ['^ls$'], saida: '', erro_comum: [] }
    const d: Desafio = { ...comum, id: 'x', tipo: 'simulador_terminal', cenario: [passo, passo] }
    const r = rascunhoInicial(d)
    expect(montarResposta(d, { ...r, comandos: ['ls'] })).toBeNull()
    expect(montarResposta(d, { ...r, comandos: ['ls', 'ls'] })).toEqual({ comandos: ['ls', 'ls'] })
  })
})
