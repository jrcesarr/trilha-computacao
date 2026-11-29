import type { Desafio } from '../lib/tipos'

export function mover<T>(itens: T[], de: number, para: number): T[] {
  if (para < 0 || para >= itens.length) return itens
  const copia = [...itens]
  const [item] = copia.splice(de, 1)
  copia.splice(para, 0, item)
  return copia
}

/** Estado da resposta enquanto o bixo responde, um campo por tipo. */
export interface Rascunho {
  escolhidas: string[]
  ordem: string[]
  pares: Record<string, string>
  linhas: number[]
  valor: string
}

export function rascunhoInicial(d: Desafio): Rascunho {
  return {
    escolhidas: [],
    ordem: d.tipo === 'ordenar' ? d.blocos.map((b) => b.id) : [],
    pares: {},
    linhas: [],
    valor: '',
  }
}

/** Monta o corpo que a API espera (backend/app/correcao.py). `null` = ainda incompleto. */
export function montarResposta(d: Desafio, r: Rascunho): unknown | null {
  switch (d.tipo) {
    case 'multipla_escolha':
    case 'critique_resposta':
      return r.escolhidas.length ? { escolhidas: r.escolhidas } : null
    case 'ordenar':
      return { ordem: r.ordem }
    case 'associar':
      return Object.keys(r.pares).length === d.esquerda.length ? { pares: r.pares } : null
    case 'encontre_problema':
      if (!r.linhas.length) return null
      if (!d.motivo) return { linhas: r.linhas }
      return r.escolhidas.length ? { linhas: r.linhas, motivo: r.escolhidas } : null
    case 'numerica': {
      const v = Number(r.valor.replace(',', '.'))
      return r.valor.trim() && Number.isFinite(v) ? { valor: v } : null
    }
    default:
      return null
  }
}
