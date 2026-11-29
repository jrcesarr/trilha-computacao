import { describe, expect, it } from 'vitest'
import { montarDocumento } from './rodarTestes'

describe('montarDocumento', () => {
  it('põe o código do bixo primeiro e os testes num script no fim, com o nonce', () => {
    const doc = montarDocumento('<main>oi</main>', "teste('a', () => {})", 'n-123')
    expect(doc.startsWith('<main>oi</main>')).toBe(true)
    expect(doc).toContain("teste('a', () => {})")
    expect(doc).toContain('"n-123"')
    expect(doc.trimEnd().endsWith('</script>')).toBe(true)
  })

  it('um </script> dentro dos testes não fecha a tag antes da hora', () => {
    const doc = montarDocumento('', "const s = '</script>'", 'n')
    expect(doc.match(/<\/script>/g)).toHaveLength(1)
    expect(doc).toContain("'<\\/script>'")
  })
})
