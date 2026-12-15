import { useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkDirective from 'remark-directive'
import remarkGfm from 'remark-gfm'
import { ShieldAlert, TriangleAlert, Lightbulb } from 'lucide-react'
import type { Termo } from '../lib/tipos'
import { CAIXAS, PREFIXO_TERMO, remarkCaixas, trocarTermos, type Caixa } from './textoDoModulo'

const ICONE_CAIXA = { atencao: TriangleAlert, seguranca: ShieldAlert, exemplo: Lightbulb }
const COR_CAIXA = { atencao: 'var(--color-dados)', seguranca: 'var(--color-produto)', exemplo: 'var(--color-front)' }

function TermoNoTexto({ termo, children }: { termo?: Termo; children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  if (!termo) return <span>{children}</span>
  return (
    <span className="relative inline">
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        className="cursor-help font-medium text-white underline decoration-front decoration-dotted decoration-2 underline-offset-4"
      >
        {children}
      </button>
      {aberto && (
        <span
          role="note"
          className="absolute top-full left-0 z-20 mt-2 block w-72 rounded-xl border border-white/20 bg-lateral p-3.5 text-sm leading-normal shadow-xl"
        >
          <b className="block font-display text-base">{termo.termo}</b>
          <span className="mt-1 block text-tinta">{termo.frase}</span>
          <span className="mt-2 block text-suave">{termo.analogia}</span>
        </span>
      )}
    </span>
  )
}

export function Markdown({ texto, termos = [] }: { texto: string; termos?: Termo[] }) {
  const porId = Object.fromEntries(termos.map((t) => [t.id, t]))
  const rotulos = Object.fromEntries(termos.map((t) => [t.id, t.termo]))

  const componentes: Components = {
    a: ({ href, children }) =>
      href?.startsWith(PREFIXO_TERMO) ? (
        <TermoNoTexto termo={porId[href.slice(PREFIXO_TERMO.length)]}>{children}</TermoNoTexto>
      ) : (
        <a href={href} target="_blank" rel="noreferrer" className="text-[#b5d3ff] underline underline-offset-2">
          {children}
        </a>
      ),
    aside: ({ children, ...props }) => {
      const tipo = (props as Record<string, unknown>)['data-caixa'] as Caixa
      const Icone = ICONE_CAIXA[tipo]
      return (
        <aside
          className="my-5 rounded-2xl border-l-4 bg-white/5 px-4 py-3"
          style={{ borderColor: COR_CAIXA[tipo] }}
          aria-label={CAIXAS[tipo]}
        >
          <b className="mb-1 flex items-center gap-2 font-display" style={{ color: COR_CAIXA[tipo] }}>
            <Icone aria-hidden className="size-4" /> {CAIXAS[tipo]}
          </b>
          {children}
        </aside>
      )
    },
    table: ({ children }) => (
      <div className="my-4 overflow-x-auto rounded-xl border border-linha">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    ),
    th: ({ children }) => <th className="bg-white/5 px-3 py-2 font-semibold">{children}</th>,
    td: ({ children }) => <td className="border-t border-linha px-3 py-2 [&_code]:whitespace-nowrap">{children}</td>,
    code: ({ children, className }) =>
      className ? (
        <code className={className}>{children}</code>
      ) : (
        <code className="rounded-md bg-lateral px-1.5 py-0.5 font-mono text-[0.88em]">{children}</code>
      ),
    pre: ({ children }) => (
      <pre className="my-4 overflow-x-auto rounded-xl bg-lateral p-4 font-mono text-[13.5px] leading-relaxed [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[1em]">
        {children}
      </pre>
    ),
    h2: ({ children }) => <h2 className="mt-8 mb-2 text-[21px] font-bold">{children}</h2>,
    h3: ({ children }) => <h3 className="mt-6 mb-2 text-[16.5px] font-bold">{children}</h3>,
    p: ({ children }) => <p className="my-3 leading-relaxed">{children}</p>,
    ul: ({ children }) => <ul className="my-3 list-disc space-y-1 pl-6">{children}</ul>,
    ol: ({ children }) => <ol className="my-3 list-decimal space-y-1 pl-6">{children}</ol>,
    blockquote: ({ children }) => (
      <blockquote className="my-4 border-l-4 border-linha-2 pl-4 text-suave">{children}</blockquote>
    ),
  }

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkDirective, remarkCaixas]} components={componentes}>
      {trocarTermos(texto, rotulos)}
    </ReactMarkdown>
  )
}
