import { CircleCheck, CircleX, Play, RotateCcw } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { rodarTestes, type ResultadoTeste } from './rodarTestes'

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
 * Editor de HTML e CSS com pré-visualização ao lado e os testes do desafio.
 * A pré-visualização atualiza enquanto o bixo digita; "Rodar testes" recarrega com os testes junto.
 */
export function EditorHtml({
  codigo,
  codigoInicial,
  testes,
  resultados,
  aoMudar,
  aoTestar,
}: {
  codigo: string
  codigoInicial: string
  testes: string
  resultados: ResultadoTeste[] | null
  aoMudar: (codigo: string) => void
  aoTestar: (codigo: string, resultados: ResultadoTeste[]) => void
}) {
  const idCampo = useId()
  const iframe = useRef<HTMLIFrameElement>(null)
  const [rodando, setRodando] = useState(false)
  const [tabLiberado, setTabLiberado] = useState(false)

  // Pré-visualização sem os testes, com um respiro para não recarregar a cada tecla.
  useEffect(() => {
    if (rodando) return
    const t = setTimeout(() => {
      if (iframe.current) iframe.current.srcdoc = codigo
    }, 300)
    return () => clearTimeout(t)
  }, [codigo, rodando])

  async function testar() {
    if (!iframe.current) return
    setRodando(true)
    const r = await rodarTestes(iframe.current, codigo, testes)
    setRodando(false)
    aoTestar(codigo, r)
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 2xl:grid-cols-2">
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
            rows={Math.min(28, Math.max(12, codigo.split('\n').length + 1))}
            className="w-full resize-y rounded-xl border border-linha-2 bg-lateral p-3 font-mono text-[13px] leading-relaxed text-tinta"
          />
        </div>
        <div className="grid gap-1.5 text-sm text-suave">
          <span>Pré-visualização</span>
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
          <Play aria-hidden className="size-4" /> {rodando ? 'Rodando…' : 'Rodar testes'}
        </button>
        <span className="text-sm text-apagado">Rodar não conta como tentativa. Quando todos passarem, envie.</span>
      </div>

      {resultados && (
        <ul className="grid gap-1.5 text-sm" aria-label="Resultado dos testes" aria-live="polite">
          {resultados.map((t) => (
            <li key={t.nome} className="flex items-start gap-2">
              {t.passou ? (
                <CircleCheck aria-label="passou" className="mt-0.5 size-4 flex-none text-menta" />
              ) : (
                <CircleX aria-label="falhou" className="mt-0.5 size-4 flex-none text-alerta" />
              )}
              <span>
                {t.nome}
                {!t.passou && t.erro && <span className="block text-apagado">{t.erro}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
