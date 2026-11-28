/** Áreas da trilha e suas cores (README, "Visual do site"). */
export type Area = 'fundamentos' | 'front' | 'back' | 'dados' | 'produto'

export const AREAS: Record<Area, { nome: string; cor: string }> = {
  fundamentos: { nome: 'Fundamentos', cor: '#FF8A65' },
  front: { nome: 'Front', cor: '#5B9BF0' },
  back: { nome: 'Back', cor: '#B48CFF' },
  dados: { nome: 'Dados e infra', cor: '#FFC65C' },
  produto: { nome: 'Produto e segurança', cor: '#FF7EB6' },
}

/** `nucleo.M04` -> front. Entregáveis: E1 é do front, E2 é do back. */
export function areaDoModulo(moduloId: string): Area {
  const codigo = moduloId.split('.').pop() ?? ''
  if (codigo === 'E1') return 'front'
  if (codigo === 'E2') return 'back'
  const n = Number(codigo.replace(/^M/, ''))
  if (n <= 2) return 'fundamentos'
  if (n <= 6) return 'front'
  if (n <= 11) return 'back'
  if (n <= 15) return 'dados'
  return 'produto'
}

/** `nucleo.M04` -> `M04` */
export function codigoDoModulo(moduloId: string): string {
  return moduloId.split('.').pop() ?? moduloId
}
