/**
 * Testes do editor de código, rodados no navegador (seção 6 da especificação).
 *
 * O código do bixo e os testes do desafio rodam juntos num iframe com `sandbox="allow-scripts"`,
 * sem `allow-same-origin`: o iframe tem uma origem própria e não alcança a sessão do site.
 * O resultado volta por `postMessage`, com um `nonce` para não confundir com outra execução.
 *
 * - `html`: o código do bixo é a página inteira, e os testes vêm num script no fim.
 * - `js`: a página é fixa (a do desafio, ou uma em branco), e o código do bixo roda num script
 *   próprio, entre o preparo e os testes. Erro no código vira um resultado reprovado, com a linha.
 * - `ts` (TypeScript com React): o compilador roda aqui, fora do iframe (ts/compilarTs.ts), e
 *   confere os tipos. O código e os testes vão para o iframe já em JavaScript (CommonJS), com o
 *   React de public/editor/runtime-react.js. Os testes ganham renderizar(), clicar(), digitar()
 *   e texto().
 * - `python`: o Pyodide roda no iframe, e os testes são em Python (ver python/rodarPython.ts).
 * - `sql`: as consultas rodam num SQLite, pelo mesmo Pyodide, e os testes são em Python
 *   (ver sql/harnessSql.ts). O resultado de cada consulta aparece no console.
 * - `texto`: um arquivo de configuração (nginx, YAML...). O texto do bixo não roda: os testes,
 *   em JavaScript, leem o texto na variável `codigo` e conferem o que precisam.
 *
 * Formato do arquivo de testes:
 *
 *   teste('Soma preço vezes quantidade', () => {
 *     esperar(totalDoCarrinho([{ preco: 10, quantidade: 2 }]) === 20, 'Para 2 itens de 10, deu outro valor.')
 *   })
 *
 * Disponíveis nos testes: teste(nome, fn), esperar(condicao, mensagem), perto(a, b, tolerancia = 2),
 * iguais(a, b) (compara arrays e objetos pelo conteúdo) e mostrar(valor) (para mensagens).
 */

import { documentoPython, entregarAtivos, PEDE_PYODIDE, PYODIDE_PRONTO } from './python/rodarPython'
import { HARNESS_SQL } from './sql/harnessSql'

export type LinguagemEditor = 'html' | 'js' | 'ts' | 'python' | 'sql' | 'texto'

/** As linguagens que rodam no Pyodide. */
export const usaPyodide = (linguagem: LinguagemEditor) => linguagem === 'python' || linguagem === 'sql'

export interface ResultadoTeste {
  nome: string
  passou: boolean
  erro?: string
}

export interface Execucao {
  resultados: ResultadoTeste[]
  /** O que o código escreveu com console.log, na ordem. */
  console: string[]
}

export const TIPO_MENSAGEM = 'trilha-testes'
export const NOME_ERRO_DO_CODIGO = 'Seu código roda sem erro'
export const NOME_ERRO_DE_TIPO = 'O TypeScript não aponta nenhum erro'
// Os testes com dados de API esperam a tela mudar (aguardar, no runtime do React). Num notebook lento,
// 5 s ficavam no limite; 10 s ainda param um laço infinito sem deixar o bixo esperando demais.
const TEMPO_LIMITE_MS = 10_000
// Em Python e em SQL, o relógio dos testes só começa depois que o Pyodide carregou (a primeira vez baixa ~13 MB).
const TEMPO_CARREGAR_PYTHON_MS = 60_000
const PAGINA_EM_BRANCO = '<!doctype html>\n<html lang="pt-BR">\n<head><meta charset="utf-8" /></head>\n<body></body>\n</html>'

/** Um `</script>` dentro do texto fecharia a tag antes da hora. */
function protegerScript(js: string): string {
  return js.replace(/<\/(script)/gi, '<\\/$1')
}

/** Antes do código do bixo: as funções dos testes, e a captura de erros e do console. */
function preparo(linhaDoCodigo: number | null): string {
  return `
(() => {
  window.__trilha = { erros: [], console: [] }
  const mostrar = (v) => {
    if (typeof v === 'string') return v
    try { return JSON.stringify(v) ?? String(v) } catch { return String(v) }
  }
  window.mostrar = mostrar
  window.iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  window.esperar = (condicao, mensagem) => { if (!condicao) throw new Error(mensagem) }
  window.perto = (a, b, tolerancia = 2) => Math.abs(a - b) <= tolerancia
  for (const nivel of ['log', 'info', 'warn', 'error']) {
    const original = console[nivel].bind(console)
    console[nivel] = (...args) => {
      if (window.__trilha.console.length < 200) window.__trilha.console.push(args.map(mostrar).join(' '))
      original(...args)
    }
  }
  const linhaDoCodigo = ${JSON.stringify(linhaDoCodigo)}
  window.addEventListener('error', (e) => {
    const linha = linhaDoCodigo !== null && e.lineno >= linhaDoCodigo ? e.lineno - linhaDoCodigo + 1 : null
    window.__trilha.erros.push(linha ? e.message + ' (linha ' + linha + ' do seu código)' : e.message)
  })
})()`
}

function executor(testes: string, nonce: string, antes: ResultadoTeste[] = []): string {
  return `
(() => {
  const testes = []
  window.teste = (nome, fn) => testes.push({ nome, fn })
  const enviar = (resultados) => parent.postMessage(
    { tipo: ${JSON.stringify(TIPO_MENSAGEM)}, nonce: ${JSON.stringify(nonce)}, resultados, console: window.__trilha.console },
    '*',
  )
  window.addEventListener('load', async () => {
    const resultados = ${JSON.stringify(antes)}
    if (window.__trilha.erros.length) {
      resultados.push({ nome: ${JSON.stringify(NOME_ERRO_DO_CODIGO)}, passou: false, erro: window.__trilha.erros[0] })
    }
    try {
${testes}
    } catch (e) {
      enviar([...resultados, { nome: 'Os testes carregaram', passou: false, erro: String(e) }])
      return
    }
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
}

/** O código já compilado de um desafio em TS (o compilador roda fora do iframe). */
export interface CodigoTs {
  js: string
  jsTestes: string
  errosDeTipo: string[]
  /** Endereço do site, de onde o iframe carrega o React. */
  origem: string
}

function documentoTs(c: CodigoTs, nonce: string, pagina: string | null): string {
  const antes: ResultadoTeste[] = [
    { nome: NOME_ERRO_DE_TIPO, passou: c.errosDeTipo.length === 0, erro: c.errosDeTipo.join('\n') || undefined },
  ]
  // Os módulos compilados usam require e exports (CommonJS). O require entrega o React e o código do bixo.
  const modulos = `
window.__trilha.modulos = Object.assign({}, window.__trilhaReact.modulos)
window.require = (nome) => {
  if (nome in window.__trilha.modulos) return window.__trilha.modulos[nome]
  throw new Error('Este módulo não existe aqui: ' + nome)
}
Object.assign(window, window.__trilhaReact.ajudantes)
window.__trilha.modulos['./desafio'] = {}`
  const embrulhar = (js: string, exportsDe: string) => `(function (exports, require) {\n${js}\n})(${exportsDe}, window.require)`
  return [
    pagina ?? PAGINA_EM_BRANCO,
    `<script src="${c.origem}/editor/runtime-react.js"></script>`,
    `<script>${protegerScript(preparo(null))}</script>`,
    `<script>${protegerScript(modulos)}</script>`,
    `<script>${protegerScript(embrulhar(c.js, "window.__trilha.modulos['./desafio']"))}</script>`,
    `<script>${protegerScript(executor(embrulhar(c.jsTestes, '{}'), nonce, antes))}</script>`,
    '',
  ].join('\n')
}

export function montarDocumento(
  codigo: string,
  testes: string,
  nonce: string,
  linguagem: LinguagemEditor = 'html',
  pagina: string | null = null,
  ts: CodigoTs | null = null,
): string {
  if (linguagem === 'ts') {
    if (!ts) throw new Error('em ts, o código precisa vir compilado')
    return documentoTs(ts, nonce, pagina)
  }
  if (linguagem === 'python') return documentoPython(codigo, testes, nonce, TIPO_MENSAGEM, NOME_ERRO_DO_CODIGO)
  if (linguagem === 'sql') return documentoPython(codigo, testes, nonce, TIPO_MENSAGEM, NOME_ERRO_DO_CODIGO, HARNESS_SQL)
  const fim = `<script>${protegerScript(executor(testes, nonce))}</script>\n`
  if (linguagem === 'texto') {
    // Vai como JSON: o texto do bixo nunca vira código na página.
    const texto = `window.codigo = ${JSON.stringify(codigo)}`
    return `${PAGINA_EM_BRANCO}\n<script>${protegerScript(preparo(null))}</script>\n<script>${protegerScript(texto)}</script>\n${fim}`
  }
  // Em html, nada pode vir antes do <!doctype> do bixo (o navegador entraria no modo de compatibilidade).
  if (linguagem === 'html') return `${codigo}\n<script>${protegerScript(preparo(null))}</script>\n${fim}`

  // O código do bixo começa na linha seguinte ao `<script>`; o preparo usa isso para dizer a linha do erro.
  // Trocar o número não muda a contagem de linhas, então dá para montar duas vezes.
  const antes = (linha: number) => `${pagina ?? PAGINA_EM_BRANCO}\n<script>${protegerScript(preparo(linha))}</script>\n<script>\n`
  const linha = antes(0).split('\n').length
  return `${antes(linha)}${protegerScript(codigo)}\n</script>\n${fim}`
}

/** Carrega o código com os testes no iframe e espera o resultado. */
export async function rodarTestes(
  iframe: HTMLIFrameElement,
  codigo: string,
  testes: string,
  linguagem: LinguagemEditor = 'html',
  pagina: string | null = null,
): Promise<Execucao> {
  const nonce = crypto.randomUUID()
  let compilado: CodigoTs | null = null
  if (linguagem === 'ts') {
    const { compilar } = await import('./ts/compilarTs')
    const c = compilar(codigo, testes)
    compilado = {
      js: c.js,
      jsTestes: c.jsTestes,
      errosDeTipo: c.erros.map((e) => `Linha ${e.linha}: ${e.mensagem}`),
      origem: window.location.origin,
    }
  }
  return new Promise((resolver) => {
    const terminar = (e: Execucao) => {
      window.removeEventListener('message', aoReceber)
      clearTimeout(relogio)
      resolver(e)
    }
    const fimDoTempo = () => {
      // Para o código que ainda roda (um laço infinito num worker, por exemplo).
      iframe.srcdoc = ''
      terminar({
        resultados: [{ nome: 'Os testes terminaram a tempo', passou: false, erro: 'A página demorou demais para responder.' }],
        console: [],
      })
    }
    const marcarTempo = (ms: number) => {
      clearTimeout(relogio)
      relogio = setTimeout(fimDoTempo, ms)
    }
    function aoReceber(ev: MessageEvent) {
      const dados = ev.data as { tipo?: string; nonce?: string; resultados?: unknown; console?: unknown } | null
      if (ev.source !== iframe.contentWindow || dados?.nonce !== nonce) return
      if (usaPyodide(linguagem) && dados.tipo === PEDE_PYODIDE && ev.source) {
        marcarTempo(TEMPO_CARREGAR_PYTHON_MS)
        entregarAtivos(ev.source as Window, nonce).catch((e: unknown) =>
          terminar({ resultados: [{ nome: 'O Python carregou', passou: false, erro: String(e instanceof Error ? e.message : e) }], console: [] }),
        )
        return
      }
      if (usaPyodide(linguagem) && dados.tipo === PYODIDE_PRONTO) {
        marcarTempo(TEMPO_LIMITE_MS)
        return
      }
      if (dados.tipo !== TIPO_MENSAGEM) return
      terminar({
        resultados: Array.isArray(dados.resultados) ? (dados.resultados as ResultadoTeste[]) : [],
        console: Array.isArray(dados.console) ? dados.console.map(String) : [],
      })
    }
    let relogio = setTimeout(fimDoTempo, TEMPO_LIMITE_MS)
    window.addEventListener('message', aoReceber)
    iframe.srcdoc = montarDocumento(codigo, testes, nonce, linguagem, pagina, compilado)
  })
}
