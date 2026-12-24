import type { ModuloTL, Papel } from './tipos'

/** Gerentes e diretor abrem o painel só para ver. Liberar, agendar e fechar ficam com o TL (a API também confere). */
export function podeVerPainel(papel: Papel | undefined): boolean {
  return papel === 'tl' || papel === 'diretor' || papel === 'gerente'
}

/** Média de tentativas a partir da qual o painel destaca o desafio. */
export const MEDIA_ALTA = 3

export function mediaAlta(media: number): boolean {
  return media > MEDIA_ALTA
}

const DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function rotuloSituacaoTL(m: Pick<ModuloTL, 'situacao' | 'liberado_em'>): string {
  if (m.situacao === 'fechado') return 'Fechado'
  const quando = DATA_HORA.format(new Date(m.liberado_em!))
  return m.situacao === 'agendado' ? `Abre ${quando}` : `Liberado desde ${quando}`
}

/** Valor para um `<input type="datetime-local">`, no fuso de quem está usando. */
export function paraCampoDataHora(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Sugestão para agendar: amanhã às 8h. */
export function amanhaAsOito(agora = new Date()): Date {
  const d = new Date(agora)
  d.setDate(d.getDate() + 1)
  d.setHours(8, 0, 0, 0)
  return d
}

export const NOME_PAPEL: Record<Papel, string> = {
  bixo: 'Bixo',
  monitor: 'Monitor',
  gerente: 'Gerente',
  diretor: 'Diretor',
  tl: 'Tech Lead',
}
