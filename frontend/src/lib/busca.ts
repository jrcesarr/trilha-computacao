import type { Termo } from './tipos'

/** Busca sem diferenciar acento e maiúscula. */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function filtrarTermos(termos: Termo[], busca: string): Termo[] {
  const q = normalizar(busca.trim())
  if (!q) return termos
  return termos.filter((t) => normalizar(`${t.termo} ${t.frase}`).includes(q))
}
