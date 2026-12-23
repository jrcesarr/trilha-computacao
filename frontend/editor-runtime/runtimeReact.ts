/**
 * React para o iframe do editor de código (desafios em TypeScript e React).
 *
 * O iframe tem origem própria (sandbox sem allow-same-origin), então não importa módulos do site.
 * Este arquivo vira um script comum em public/editor/runtime-react.js (`npm run runtime`), que o
 * iframe carrega com <script src>. Ele expõe o React para o `require` do código compilado e as
 * funções que os testes usam para renderizar e interagir.
 */
import * as React from 'react'
import { flushSync } from 'react-dom'
import * as ReactDOMClient from 'react-dom/client'
import * as JSXRuntime from 'react/jsx-runtime'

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

Object.assign(window, {
  __trilhaReact: {
    modulos: { react: React, 'react/jsx-runtime': JSXRuntime, 'react-dom/client': ReactDOMClient },
    ajudantes: { renderizar, clicar, digitar, texto },
  },
})
