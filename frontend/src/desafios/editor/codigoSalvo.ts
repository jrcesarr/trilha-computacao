/** O código do editor fica salvo no navegador, para não perder o trabalho ao recarregar a página. */

const chave = (desafioId: string) => `trilha:codigo:${desafioId}`

export function lerCodigoSalvo(desafioId: string): string | null {
  try {
    return localStorage.getItem(chave(desafioId))
  } catch {
    return null
  }
}

export function salvarCodigo(desafioId: string, codigo: string): void {
  try {
    localStorage.setItem(chave(desafioId), codigo)
  } catch {
    // Sem espaço ou em modo privado: segue sem salvar.
  }
}
