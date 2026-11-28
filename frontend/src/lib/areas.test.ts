import { describe, expect, it } from 'vitest'
import { areaDoModulo, codigoDoModulo } from './areas'

describe('areaDoModulo', () => {
  it.each([
    ['nucleo.M01', 'fundamentos'],
    ['nucleo.M02', 'fundamentos'],
    ['nucleo.M03', 'front'],
    ['nucleo.M06', 'front'],
    ['nucleo.E1', 'front'],
    ['nucleo.M07', 'back'],
    ['nucleo.M11', 'back'],
    ['nucleo.E2', 'back'],
    ['nucleo.M12', 'dados'],
    ['nucleo.M15', 'dados'],
    ['nucleo.M16', 'produto'],
    ['nucleo.M18', 'produto'],
  ])('%s é da área %s', (id, area) => {
    expect(areaDoModulo(id)).toBe(area)
  })

  it('tira a trilha do código', () => {
    expect(codigoDoModulo('nucleo.M04')).toBe('M04')
  })
})
