import type { Desafio, Verificacao } from '../lib/tipos'
import type { Execucao } from './editor/rodarTestes'

/** Mesmo formato que a API aceita (backend/app/github.py). */
export const RE_LINK_PR = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+(?:[/?#].*)?$/

export function mover<T>(itens: T[], de: number, para: number): T[] {
  if (para < 0 || para >= itens.length) return itens
  const copia = [...itens]
  const [item] = copia.splice(de, 1)
  copia.splice(para, 0, item)
  return copia
}

/** Estado da resposta enquanto o bixo responde, um campo por tipo. */
export interface Rascunho {
  url: string
  escolhidas: string[]
  ordem: string[]
  pares: Record<string, string>
  linhas: number[]
  valor: string
  codigo: string
  /** Simulador de terminal: o comando aceito em cada passo já feito. */
  comandos: string[]
  /** Os testes rodados por último, e em qual versão do código. */
  testado: { codigo: string; execucao: Execucao } | null
}

export function rascunhoInicial(d: Desafio, codigoSalvo: string | null = null): Rascunho {
  return {
    url: '',
    escolhidas: [],
    ordem: d.tipo === 'ordenar' ? d.blocos.map((b) => b.id) : [],
    pares: {},
    linhas: [],
    valor: '',
    codigo: d.tipo === 'editor_codigo' ? (codigoSalvo ?? d.codigo_inicial) : '',
    comandos: [],
    testado: null,
  }
}

/** Monta o corpo que a API espera (backend/app/correcao.py). `null` = ainda incompleto. */
export function montarResposta(d: Desafio, r: Rascunho): unknown | null {
  if (!d.suportado) return null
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
    case 'repositorio':
      return RE_LINK_PR.test(r.url.trim()) ? { url: r.url.trim() } : null
    case 'editor_codigo':
      // Só envia quando os testes do código que está no editor agora passaram todos.
      if (r.testado?.codigo !== r.codigo) return null
      return r.testado.execucao.resultados.length && r.testado.execucao.resultados.every((t) => t.passou)
        ? { codigo: r.codigo, resultados: r.testado.execucao.resultados }
        : null
    case 'simulador_terminal':
      return r.comandos.length === d.cenario.length ? { comandos: r.comandos } : null
    case 'codigo_verificacao': {
      if (d.quantos_codigos <= 1) return r.valor.trim() ? { codigo: r.valor.trim() } : null
      const codigos = separarCodigos(r.valor)
      return codigos.length ? { codigos } : null
    }
    case 'numerica': {
      const v = Number(r.valor.replace(',', '.'))
      return r.valor.trim() && Number.isFinite(v) ? { valor: v } : null
    }
    default:
      return null
  }
}

/** O que cada parte da conferência quer dizer, na ordem em que aparece para o bixo. */
export const ROTULOS_PARTES: Record<'autor' | 'repositorio' | Verificacao, string> = {
  autor: 'O PR foi aberto pela sua conta do GitHub',
  repositorio: 'É no repositório do exercício',
  pr_aberto: 'O PR está aberto (ou já foi aceito)',
  nao_da_main: 'Vem de uma branch sua, não da main',
  descricao_preenchida: 'A descrição está preenchida',
  ci_verde: 'O CI passou',
  protecao_main: 'A main do repositório está protegida',
  main_exige_review: 'A main só aceita PR, com pelo menos uma aprovação',
  main_exige_ci: 'A main exige o CI verde para o merge',
  main_sem_force_push: 'A main bloqueia o force push',
  aprovado_por_monitor: 'Um monitor aprovou o PR',
}

/** Vários códigos colados de uma vez: um por linha, ou separados por espaço ou vírgula. */
export function separarCodigos(texto: string): string[] {
  return [...new Set(texto.split(/[\s,;]+/).filter(Boolean))].slice(0, 20)
}
