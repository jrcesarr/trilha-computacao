/**
 * Posição de cada desafio no mapa do módulo: a coluna é a profundidade no grafo de `depende_de`
 * (quem não depende de ninguém fica na coluna 0), e a linha é a ordem dentro da coluna.
 */
export interface Posicao {
  coluna: number
  linha: number
}

export interface LayoutMapa {
  posicoes: Record<string, Posicao>
  colunas: number
  linhas: number
  arestas: [de: string, para: string][]
}

export function layoutMapa(desafios: { id: string; depende_de: string[] }[]): LayoutMapa {
  const ids = new Set(desafios.map((d) => d.id))
  const deps = Object.fromEntries(desafios.map((d) => [d.id, d.depende_de.filter((x) => ids.has(x))]))
  const profundidade: Record<string, number> = {}

  // O CI garante que não há ciclo; o `visitando` só evita laço infinito se um escapar.
  const visitando = new Set<string>()
  const calcular = (id: string): number => {
    if (id in profundidade) return profundidade[id]
    if (visitando.has(id)) return 0
    visitando.add(id)
    const p = deps[id].length ? Math.max(...deps[id].map(calcular)) + 1 : 0
    visitando.delete(id)
    profundidade[id] = p
    return p
  }

  const posicoes: Record<string, Posicao> = {}
  const porColuna: number[] = []
  for (const d of desafios) {
    const coluna = calcular(d.id)
    porColuna[coluna] = (porColuna[coluna] ?? 0) + 1
    posicoes[d.id] = { coluna, linha: porColuna[coluna] - 1 }
  }

  return {
    posicoes,
    colunas: porColuna.length,
    linhas: Math.max(0, ...porColuna.map((n) => n ?? 0)),
    arestas: desafios.flatMap((d) => deps[d.id].map((dep) => [dep, d.id] as [string, string])),
  }
}

/** `nucleo.M01.D3` -> `D3` */
export function codigoDoDesafio(id: string): string {
  return id.split('.').pop() ?? id
}
