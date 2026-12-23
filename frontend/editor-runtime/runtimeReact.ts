/**
 * React para o iframe do editor de código (desafios em TypeScript e React).
 *
 * O iframe tem origem própria (sandbox sem allow-same-origin), então não importa módulos do site.
 * Este arquivo vira um script comum em public/editor/runtime-react.js (`npm run runtime`), que o
 * iframe carrega com <script src>. Ele expõe o React para o `require` do código compilado e as
 * funções que os testes usam para renderizar e interagir.
 */
import * as ReactQuery from '@tanstack/react-query'
import * as React from 'react'
import { flushSync } from 'react-dom'
import * as ReactDOMClient from 'react-dom/client'
import * as JSXRuntime from 'react/jsx-runtime'
import * as ReactRouter from 'react-router'

const proximoTique = () => new Promise<void>((resolver) => setTimeout(resolver, 0))

/** Renderiza o elemento num container novo e devolve o container, já com a tela pronta. */
function renderizar(elemento: React.ReactNode): HTMLElement {
  const container = document.createElement('div')
  document.body.append(container)
  const raiz = ReactDOMClient.createRoot(container)
  flushSync(() => raiz.render(elemento))
  return container
}

/** Clica e espera o React atualizar a tela. */
async function clicar(el: Element | null): Promise<void> {
  if (!el) throw new Error('Tentei clicar num elemento que não existe.')
  ;(el as HTMLElement).click()
  await proximoTique()
}

/** Digita num campo controlado pelo React (trocar o value direto não avisa o React). */
async function digitar(el: Element | null, texto: string): Promise<void> {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement))
    throw new Error('Tentei digitar num elemento que não é um campo.')
  const prototipo = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype
  Object.getOwnPropertyDescriptor(prototipo, 'value')?.set?.call(el, texto)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  await proximoTique()
}

/** O texto visível, com os espaços normalizados (inclusive o espaço fixo do toLocaleString). */
const texto = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()

/**
 * Espera a condição ficar verdadeira (dados que chegam depois, por exemplo). Se não ficar, falha com a
 * mensagem. O limite é curto porque todos os testes juntos têm 10 s (TEMPO_LIMITE_MS).
 */
async function aguardar(condicao: () => boolean, mensagem: string, limiteMs = 1000): Promise<void> {
  const fim = Date.now() + limiteMs
  for (;;) {
    let ok = false
    try {
      ok = condicao()
    } catch {
      ok = false
    }
    if (ok) return
    if (Date.now() > fim) throw new Error(mensagem)
    await new Promise((resolver) => setTimeout(resolver, 10))
  }
}

interface RespostaSimulada {
  status?: number
  corpo?: unknown
  /** Milissegundos até a resposta chegar. */
  atraso?: number
}

/**
 * Troca o fetch por uma API de mentira: cada caminho (como `/api/itens`) devolve a resposta dada.
 * Assim os testes não dependem da rede. Devolve a lista de caminhos chamados, na ordem.
 */
function simularApi(rotas: Record<string, RespostaSimulada>): string[] {
  const chamadas: string[] = []
  window.fetch = async (entrada: RequestInfo | URL) => {
    const url = new URL(entrada instanceof Request ? entrada.url : String(entrada), 'http://api.simulada')
    const caminho = url.pathname + url.search
    chamadas.push(caminho)
    const r = rotas[caminho] ?? rotas[url.pathname] ?? { status: 404, corpo: { detail: 'Não encontrado' } }
    if (r.atraso) await new Promise((resolver) => setTimeout(resolver, r.atraso))
    return new Response(JSON.stringify(r.corpo ?? null), {
      status: r.status ?? 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return chamadas
}

/** Embrulha o elemento num QueryClient novo, sem novas tentativas (um erro aparece na hora). */
function comQuery(elemento: React.ReactNode): React.ReactElement {
  const cliente = new ReactQuery.QueryClient({ defaultOptions: { queries: { retry: false } } })
  return React.createElement(ReactQuery.QueryClientProvider, { client: cliente }, elemento)
}

/** Renderiza como se o navegador estivesse no caminho dado, sem mexer no endereço de verdade. */
function naRota(caminho: string, elemento: React.ReactNode): React.ReactElement {
  return React.createElement(ReactRouter.MemoryRouter, { initialEntries: [caminho] }, elemento)
}

Object.assign(window, {
  __trilhaReact: {
    modulos: {
      react: React,
      'react/jsx-runtime': JSXRuntime,
      'react-dom/client': ReactDOMClient,
      '@tanstack/react-query': ReactQuery,
      'react-router': ReactRouter,
    },
    ajudantes: { renderizar, clicar, digitar, texto, aguardar, simularApi, comQuery, naRota },
  },
})
