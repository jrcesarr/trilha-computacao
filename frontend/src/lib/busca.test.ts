import { describe, expect, it } from 'vitest'
import { filtrarTermos, normalizar } from './busca'
import type { Termo } from './tipos'

const t = (termo: string, frase = ''): Termo => ({
  id: termo,
  termo,
  frase,
  analogia: '',
  confunde_com: [],
  modulo: 'nucleo.M01',
})

describe('busca no dicionário', () => {
  it('ignora acento e maiúscula', () => {
    expect(normalizar('Variável')).toBe('variavel')
    expect(filtrarTermos([t('Variável de ambiente'), t('PATH')], 'VARIAVEL').map((x) => x.termo)).toEqual([
      'Variável de ambiente',
    ])
  })

  it('procura também na frase, e busca vazia devolve tudo', () => {
    const termos = [t('PATH', 'Lista de pastas'), t('Terminal')]
    expect(filtrarTermos(termos, 'pastas')).toHaveLength(1)
    expect(filtrarTermos(termos, '  ')).toHaveLength(2)
  })
})
