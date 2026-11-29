import { describe, expect, it } from 'vitest'
import { amanhaAsOito, mediaAlta, paraCampoDataHora, rotuloSituacaoTL } from './tl'

describe('painel do TL', () => {
  it('destaca média acima de 3', () => {
    expect(mediaAlta(3)).toBe(false)
    expect(mediaAlta(3.1)).toBe(true)
  })

  it('rótulo da situação', () => {
    expect(rotuloSituacaoTL({ situacao: 'fechado', liberado_em: null })).toBe('Fechado')
    expect(rotuloSituacaoTL({ situacao: 'agendado', liberado_em: '2027-03-10T11:00:00Z' })).toMatch(/^Abre .*10\/03/)
    expect(rotuloSituacaoTL({ situacao: 'liberado', liberado_em: '2027-03-01T11:00:00Z' })).toMatch(/^Liberado desde/)
  })

  it('formata para o campo de data e hora e sugere amanhã às 8h', () => {
    const d = amanhaAsOito(new Date(2027, 2, 9, 22, 30))
    expect(paraCampoDataHora(d)).toBe('2027-03-10T08:00')
  })
})
