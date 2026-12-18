/**
 * Testes do editor de HTML e CSS, rodados no navegador (seção 6 da especificação).
 *
 * O código do bixo e os testes do desafio rodam juntos num iframe com `sandbox="allow-scripts"`,
 * sem `allow-same-origin`: o iframe tem uma origem própria e não alcança a sessão do site.
 * O resultado volta por `postMessage`, com um `nonce` para não confundir com outra execução.
 *
 * Formato do arquivo de testes:
 *
 *   teste('O cartão fica no meio na horizontal', () => {
 *     const c = document.querySelector('.cartao').getBoundingClientRect()
 *     esperar(perto(c.left + c.width / 2, innerWidth / 2), 'O cartão está fora do meio.')
 *   })
 */

export interface ResultadoTeste {
  nome: string
  passou: boolean
  erro?: string
}

export const TIPO_MENSAGEM = 'trilha-testes'
const TEMPO_LIMITE_MS = 5000

/** Um `</script>` dentro do texto fecharia a tag antes da hora. */
function protegerScript(js: string): string {
  return js.replace(/<\/(script)/gi, '<\\/$1')
}

export function montarDocumento(codigo: string, testes: string, nonce: string): string {
  const executor = `
(() => {
  const testes = []
  const enviar = (resultados) => parent.postMessage({ tipo: ${JSON.stringify(TIPO_MENSAGEM)}, nonce: ${JSON.stringify(nonce)}, resultados }, '*')
  window.teste = (nome, fn) => testes.push({ nome, fn })
  window.esperar = (condicao, mensagem) => { if (!condicao) throw new Error(mensagem) }
  window.perto = (a, b, tolerancia = 2) => Math.abs(a - b) <= tolerancia
  window.addEventListener('load', async () => {
    try {
${testes}
    } catch (e) {
      enviar([{ nome: 'Os testes carregaram', passou: false, erro: String(e) }])
      return
    }
    const resultados = []
    for (const t of testes) {
      try {
        await t.fn()
        resultados.push({ nome: t.nome, passou: true })
      } catch (e) {
        resultados.push({ nome: t.nome, passou: false, erro: e instanceof Error ? e.message : String(e) })
      }
    }
    enviar(resultados)
  })
})()`
  return `${codigo}\n<script>${protegerScript(executor)}</script>\n`
}

/** Carrega o código com os testes no iframe e espera o resultado. */
export function rodarTestes(iframe: HTMLIFrameElement, codigo: string, testes: string): Promise<ResultadoTeste[]> {
  const nonce = crypto.randomUUID()
  return new Promise((resolver) => {
    const terminar = (resultados: ResultadoTeste[]) => {
      window.removeEventListener('message', aoReceber)
      clearTimeout(relogio)
      resolver(resultados)
    }
    function aoReceber(ev: MessageEvent) {
      const dados = ev.data as { tipo?: string; nonce?: string; resultados?: ResultadoTeste[] } | null
      if (ev.source !== iframe.contentWindow || dados?.tipo !== TIPO_MENSAGEM || dados.nonce !== nonce) return
      terminar(Array.isArray(dados.resultados) ? dados.resultados : [])
    }
    const relogio = setTimeout(
      () => terminar([{ nome: 'Os testes terminaram a tempo', passou: false, erro: 'A página demorou demais para carregar.' }]),
      TEMPO_LIMITE_MS,
    )
    window.addEventListener('message', aoReceber)
    iframe.srcdoc = montarDocumento(codigo, testes, nonce)
  })
}
