/** Funções puras do texto dos módulos (seção 3 da especificação). */

export const CAIXAS = {
  atencao: 'Atenção',
  seguranca: 'Segurança',
  exemplo: 'Exemplo',
} as const

export type Caixa = keyof typeof CAIXAS

const RE_TERMO = /\[\[([^[\]|]+)(?:\|([^[\]]+))?\]\]/g
export const PREFIXO_TERMO = '#termo-'

/**
 * Como o nome do verbete aparece no meio da frase: "Caminho absoluto" vira "caminho absoluto",
 * mas siglas e nomes com outra maiúscula ficam como estão ("PATH", "Pull Request", ".env").
 */
export function rotuloNoTexto(termo: string): string {
  const resto = termo.slice(1)
  return resto === resto.toLowerCase() ? termo.charAt(0).toLowerCase() + resto : termo
}

/**
 * `[[path]]` vira um link `[PATH](#termo-path)`, que o componente de Markdown troca pelo verbete.
 * `[[commit|commits]]` usa o texto depois da barra, para plural e flexões.
 */
export function trocarTermos(texto: string, rotulos: Record<string, string>): string {
  return texto.replace(RE_TERMO, (_, id: string, texto?: string) => {
    const rotulo = texto ?? (rotulos[id] ? rotuloNoTexto(rotulos[id]) : id)
    return `[${rotulo}](${PREFIXO_TERMO}${id})`
  })
}

interface No {
  type: string
  name?: string
  children?: No[]
  data?: { hName?: string; hProperties?: Record<string, unknown> }
}

/**
 * Plugin do remark: `:::atencao`, `:::seguranca` e `:::exemplo` viram `<aside data-caixa="...">`.
 * Outras diretivas ficam como texto comum, para um erro de digitação não sumir com o conteúdo.
 */
export function remarkCaixas() {
  return (arvore: No) => {
    const visitar = (no: No) => {
      if (no.type === 'containerDirective' && no.name && no.name in CAIXAS) {
        no.data = { hName: 'aside', hProperties: { 'data-caixa': no.name } }
      } else if (no.type === 'containerDirective' || no.type === 'leafDirective' || no.type === 'textDirective') {
        no.data = { hName: 'div' }
      }
      no.children?.forEach(visitar)
    }
    visitar(arvore)
  }
}
