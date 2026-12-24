import { AREAS, areaDoModulo, codigoDoModulo } from './areas'
import { dataHora } from './progresso'
import type { Modulo, ModuloResumo } from './tipos'
import { codigoDoDesafio } from '../modulo/layoutMapa'
import { TIPOS } from '../modulo/tiposDesafio'

/** Uma linha do painel de partidas do Início. */
export interface Partida {
  chave: string
  codigo: string
  cor: string
  destino: string
  detalhe: string
  status: string
  corStatus: string
  para: string
}

/** Desafios disponíveis no módulo atual, depois os outros módulos abertos e os agendados. */
export function montarPartidas(modulos: ModuloResumo[], atual: Modulo | undefined): Partida[] {
  const linhas: Partida[] = []
  if (atual) {
    const cor = AREAS[areaDoModulo(atual.id)].cor
    for (const d of atual.desafios.filter((d) => d.estado === 'disponivel').slice(0, 4)) {
      linhas.push({
        chave: d.desafio.id,
        codigo: codigoDoDesafio(d.desafio.id),
        cor,
        destino: d.desafio.titulo ?? TIPOS[d.desafio.tipo].nome,
        detalhe: `${codigoDoModulo(atual.id)} · ${TIPOS[d.desafio.tipo].nome}${d.desafio.obrigatorio ? '' : ' · opcional'}`,
        status: 'Disponível',
        corStatus: 'text-[#6ff3c8]',
        para: `/modulos/${atual.id}?desafio=${encodeURIComponent(d.desafio.id)}`,
      })
    }
  }
  const abertos = modulos.filter((m) => m.situacao === 'liberado' && !m.concluido && m.id !== atual?.id).slice(0, 2)
  const agendados = modulos
    .filter((m) => m.situacao === 'agendado' && m.liberado_em)
    .sort((a, b) => a.liberado_em!.localeCompare(b.liberado_em!))
    .slice(0, 3)
  for (const m of [...abertos, ...agendados]) {
    const agendado = m.situacao === 'agendado'
    linhas.push({
      chave: m.id,
      codigo: codigoDoModulo(m.id),
      cor: AREAS[areaDoModulo(m.id)].cor,
      destino: m.titulo,
      detalhe: agendado ? 'Módulo · agendado pelo TL' : 'Módulo · liberado',
      status: agendado ? `Abre ${dataHora(m.liberado_em!)}` : 'Liberado',
      corStatus: agendado ? 'text-dados' : 'text-[#b5d3ff]',
      para: agendado ? '/trilhas' : `/modulos/${m.id}`,
    })
  }
  return linhas
}

