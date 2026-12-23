import { describe, expect, it } from 'vitest'
import { compilar } from './compilarTs'

describe('compilar', () => {
  it('aponta o erro de tipo na linha certa, em português', () => {
    const { erros } = compilar('const a = 1\nconst n: number = "oi"\n', '')
    expect(erros).toHaveLength(1)
    expect(erros[0].linha).toBe(2)
    expect(erros[0].mensagem).toContain("O tipo 'string' não pode ser atribuído ao tipo 'number'")
  })

  it('aceita um componente React tipado e transpila para CommonJS com o jsx automático', () => {
    const codigo = [
      "import { useState } from 'react'",
      'export function Contador({ inicio }: { inicio: number }) {',
      '  const [n, setN] = useState(inicio)',
      '  return <button onClick={() => setN(n + 1)}>{n}</button>',
      '}',
    ].join('\n')
    const { js, erros } = compilar(codigo, '')
    expect(erros).toEqual([])
    expect(js).toContain('require("react/jsx-runtime")')
    expect(js).toContain('exports.Contador')
  })

  it('no modo strict, prop sem tipo é erro', () => {
    const { erros } = compilar('export function A(props) { return props }', '')
    expect(erros.length).toBeGreaterThan(0)
  })

  it('transpila os testes mesmo sem conferir os tipos deles', () => {
    const { jsTestes } = compilar('', "import { A } from './desafio'\nconst x: number = 'não confere'\nteste('a', () => A)")
    expect(jsTestes).toContain('require("./desafio")')
  })
})
