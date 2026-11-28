import type { ModuloResumo, Trilha } from './tipos'

/** Primeiro módulo liberado e não concluído, na ordem sugerida da trilha. */
export function proximoModulo(trilhas: Trilha[]): ModuloResumo | null {
  for (const t of trilhas) {
    const m = t.modulos.find((m) => m.situacao === 'liberado' && !m.concluido)
    if (m) return m
  }
  return null
}

/** Módulos agendados, do mais próximo ao mais distante. */
export function proximasPartidas(trilhas: Trilha[]): ModuloResumo[] {
  return trilhas
    .flatMap((t) => t.modulos)
    .filter((m) => m.situacao === 'agendado' && m.liberado_em)
    .sort((a, b) => a.liberado_em!.localeCompare(b.liberado_em!))
}

export function totais(trilhas: Trilha[]) {
  const modulos = trilhas.flatMap((t) => t.modulos)
  return {
    desafios: modulos.reduce((s, m) => s + m.obrigatorios, 0),
    desafiosConcluidos: modulos.reduce((s, m) => s + m.obrigatorios_concluidos, 0),
    modulos: modulos.length,
    modulosConcluidos: modulos.filter((m) => m.concluido).length,
  }
}

export type StatusModulo = 'concluido' | 'andamento' | 'liberado' | 'agendado' | 'fechado'

export function statusDoModulo(m: ModuloResumo): StatusModulo {
  if (m.concluido) return 'concluido'
  if (m.situacao !== 'liberado') return m.situacao
  return m.obrigatorios_concluidos > 0 ? 'andamento' : 'liberado'
}

const DATA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })
const DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function rotuloStatus(m: ModuloResumo): string {
  const s = statusDoModulo(m)
  switch (s) {
    case 'concluido':
      return 'Concluído'
    case 'andamento':
      return 'Em andamento'
    case 'liberado':
      return 'Liberado'
    case 'agendado':
      return `Abre em ${DATA.format(new Date(m.liberado_em!))}`
    case 'fechado':
      return 'Ainda fechado'
  }
}

export function dataHora(iso: string): string {
  return DATA_HORA.format(new Date(iso))
}

export function duracao(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const resto = min % 60
  return resto ? `${h} h ${resto} min` : `${h} h`
}
