import { CircleCheck, CircleX, Play, RotateCcw } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { carregarAtivos } from './python/rodarPython'
import { rodarTestes, usaPyodide, type Execucao, type LinguagemEditor } from './rodarTestes'

const ESPACOS_DO_TAB = '  '

/** Tab no editor indenta em vez de sair do campo. Esc e depois Tab saem, para quem usa teclado. */
function inserirTab(ev: KeyboardEvent<HTMLTextAreaElement>, aoMudar: (codigo: string) => void, liberado: boolean) {
  if (ev.key !== 'Tab' || ev.shiftKey || liberado) return
  ev.preventDefault()
  const el = ev.currentTarget
  const { selectionStart: ini, selectionEnd: fim, value } = el
  aoMudar(value.slice(0, ini) + ESPACOS_DO_TAB + value.slice(fim))
  requestAnimationFrame(() => el.setSelectionRange(ini + ESPACOS_DO_TAB.length, ini + ESPACOS_DO_TAB.length))
}

/**
 * Editor de código com os testes do desafio.
 *
 * - `html`: a pré-visualização atualiza enquanto o bixo digita.
 * - `js` e `ts`: o código só roda no botão (um laço infinito travaria a aba a cada tecla). Mostra a
 *   página do desafio, se houver (em ts, o que os testes renderizaram), e o que o código escreveu
 *   no console. Em ts, o compilador confere os tipos antes.
 * - `python`: também só no botão, e sem página. O que o código imprime aparece como console.
 * - `sql`: como o python, e o console mostra a tabela que cada consulta devolveu.
 * - `texto`: um arquivo de configuração. Nada roda; os testes só leem o texto.
 */
export function EditorCodigo({
  linguagem,
  codigo,
  codigoInicial,
  testes,
  pagina,
  execucao,
  aoMudar,
  aoTestar,
}: {
  linguagem: LinguagemEditor
  codigo: string
  codigoInicial: string
  testes: string
  pagina: string | null
  execucao: Execucao | null
  aoMudar: (codigo: string) => void
  aoTestar: (codigo: string, e: Execucao) => void
}) {
  const idCampo = useId()
  const iframe = useRef<HTMLIFrameElement>(null)
  const [rodando, setRodando] = useState(false)
  const [tabLiberado, setTabLiberado] = useState(false)
  const mostraPagina = linguagem === 'html' || linguagem === 'ts' || (linguagem === 'js' && pagina !== null)
  const rotuloPagina = { html: 'Pré-visualização', js: 'A página, depois de rodar', ts: 'O que os testes mostraram', python: '', sql: '', texto: '' }[linguagem]
  const rotuloRodando = { html: 'Rodando…', js: 'Rodando…', ts: 'Compilando e rodando…', python: 'Rodando o Python…', sql: 'Rodando as consultas…', texto: 'Conferindo…' }[linguagem]

  // Em Python, já começa a baixar o Pyodide enquanto o bixo lê o enunciado.
  useEffect(() => {
    if (usaPyodide(linguagem)) carregarAtivos().catch(() => {})
  }, [linguagem])

  // Pré-visualização do html sem os testes, com um respiro para não recarregar a cada tecla.
  useEffect(() => {
    if (linguagem !== 'html' || rodando) return
    const t = setTimeout(() => {
      if (iframe.current) iframe.current.srcdoc = codigo
    }, 300)
    return () => clearTimeout(t)
  }, [codigo, rodando, linguagem])

  // Em js com página, mostra a página do desafio antes do primeiro "Rodar".
  useEffect(() => {
    if (linguagem !== 'html' && pagina !== null && iframe.current && !iframe.current.srcdoc) iframe.current.srcdoc = pagina
  }, [linguagem, pagina])

  async function testar() {
    if (!iframe.current) return
    setRodando(true)
    const e = await rodarTestes(iframe.current, codigo, testes, linguagem, pagina)
    setRodando(false)
    aoTestar(codigo, e)
  }

  return (
    <div className="grid gap-3">
      <div className={`grid gap-3 ${mostraPagina ? '2xl:grid-cols-2' : ''}`}>
        <div className="grid gap-1.5 text-sm text-suave">
          <span className="flex items-center justify-between">
            <label htmlFor={idCampo}>Seu código</label>
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-apagado hover:text-tinta"
              onClick={() => aoMudar(codigoInicial)}
            >
              <RotateCcw aria-hidden className="size-3.5" /> Voltar ao início
            </button>
          </span>
          <textarea
            id={idCampo}
            value={codigo}
            spellCheck={false}
            wrap="off"
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(e) => aoMudar(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setTabLiberado(true)
              else if (e.key !== 'Tab') setTabLiberado(false)
              inserirTab(e, aoMudar, tabLiberado)
            }}
            onBlur={() => setTabLiberado(false)}
            rows={Math.min(28, Math.max(10, codigo.split('\n').length + 1))}
            className="w-full resize-y rounded-xl border border-linha-2 bg-lateral p-3 font-mono text-[13px] leading-relaxed text-tinta"
          />
        </div>
        {/* Sem página para mostrar (funções puras), o iframe fica escondido, mas é nele que o código roda. */}
        <div className={mostraPagina ? 'grid gap-1.5 text-sm text-suave' : 'hidden'}>
          <span>{rotuloPagina}</span>
          <iframe
            ref={iframe}
            title="Pré-visualização do seu código"
            sandbox="allow-scripts"
            className="h-72 w-full rounded-xl border border-linha-2 bg-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="botao-fantasma" disabled={rodando} onClick={testar}>
          <Play aria-hidden className="size-4" /> {rodando ? rotuloRodando : 'Rodar testes'}
        </button>
        <span className="text-sm text-apagado">Rodar não conta como tentativa. Quando todos passarem, envie.</span>
      </div>

      {execucao && (
        <>
          <ul className="grid gap-1.5 text-sm" aria-label="Resultado dos testes" aria-live="polite">
            {execucao.resultados.map((t) => (
              <li key={t.nome} className="flex items-start gap-2">
                {t.passou ? (
                  <CircleCheck aria-label="passou" className="mt-0.5 size-4 flex-none text-menta" />
                ) : (
                  <CircleX aria-label="falhou" className="mt-0.5 size-4 flex-none text-alerta" />
                )}
                <span>
                  {t.nome}
                  {!t.passou && t.erro && <span className="block whitespace-pre-line text-apagado">{t.erro}</span>}
                </span>
              </li>
            ))}
          </ul>
          {execucao.console.length > 0 && (
            <figure>
              <figcaption className="mb-1 text-sm text-suave">{{ html: 'Console', js: 'Console', ts: 'Console', python: 'O que o código imprimiu', sql: 'O que cada consulta devolveu', texto: 'Console' }[linguagem]}</figcaption>
              <pre
                aria-label="Saída do console"
                className={`${linguagem === 'sql' ? 'max-h-96' : 'max-h-48'} overflow-auto rounded-xl bg-lateral p-3 font-mono text-[13px] leading-relaxed`}
              >
                {execucao.console.join('\n')}
              </pre>
            </figure>
          )}
        </>
      )}
    </div>
  )
}
