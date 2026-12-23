import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { PassoTerminal, Termo } from '../lib/tipos'
import { Markdown } from '../modulo/Markdown'

interface Linha {
  prompt: string
  comando: string
  saida: string
  tipo: 'ok' | 'erro' | 'neutro'
}

const ERRO_GENERICO = 'Esse comando não cumpre o objetivo deste passo. Releia o objetivo e tente de novo.'

/** Regex que vem do conteúdo; uma inválida nunca casa, em vez de quebrar a tela. */
function casa(padrao: string, comando: string): boolean {
  try {
    return new RegExp(padrao).test(comando)
  } catch {
    return false
  }
}

/** O que acontece quando o bixo digita `comando` no passo `passo`. */
function avaliarComando(passo: PassoTerminal, comando: string): { avanca: boolean; saida: string } {
  if (passo.aceita.some((p) => casa(p, comando))) return { avanca: true, saida: passo.saida }
  const comum = passo.erro_comum.find((e) => casa(e.padrao, comando))
  return { avanca: false, saida: comum?.mensagem ?? ERRO_GENERICO }
}

/**
 * Um terminal de mentira: cada passo do cenário espera um comando. O que casa com o passo
 * mostra a saída e avança; o resto mostra a explicação do erro e fica no mesmo passo.
 * Os comandos aceitos vão para a correção, que confere de novo no servidor.
 */
export function SimuladorTerminal({
  cenario,
  termos,
  comandos,
  aoMudar,
}: {
  cenario: PassoTerminal[]
  termos: Termo[]
  comandos: string[]
  aoMudar: (comandos: string[]) => void
}) {
  const [historico, setHistorico] = useState<Linha[]>([])
  const [entrada, setEntrada] = useState('')
  // Seta para cima e para baixo, como num terminal de verdade.
  const [digitados, setDigitados] = useState<string[]>([])
  const [voltando, setVoltando] = useState<number | null>(null)
  const log = useRef<HTMLDivElement>(null)
  const passoAtual = cenario[comandos.length]
  const completo = comandos.length >= cenario.length
  const prompt = passoAtual?.prompt ?? cenario[cenario.length - 1]?.prompt ?? '$'

  useEffect(() => {
    // Rola só o terminal, nunca a página.
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [historico])

  function rodar() {
    const comando = entrada.trim()
    setEntrada('')
    setVoltando(null)
    if (comando) setDigitados((d) => [...d, comando])
    if (comando === 'clear') {
      setHistorico([])
      return
    }
    if (!comando || !passoAtual) {
      const saida = comando ? 'O cenário já terminou. Envie a resposta ou recomece.' : ''
      setHistorico((h) => [...h, { prompt, comando, saida, tipo: 'neutro' }])
      return
    }
    const { avanca, saida } = avaliarComando(passoAtual, comando)
    setHistorico((h) => [...h, { prompt, comando, saida, tipo: avanca ? 'ok' : 'erro' }])
    if (avanca) aoMudar([...comandos, comando])
  }

  function aoTeclar(ev: KeyboardEvent<HTMLInputElement>) {
    if (ev.key === 'Enter') {
      // Dentro do formulário do desafio: Enter roda o comando, não envia a resposta.
      ev.preventDefault()
      rodar()
    } else if (ev.key === 'ArrowUp' && digitados.length) {
      ev.preventDefault()
      const i = voltando === null ? digitados.length - 1 : Math.max(0, voltando - 1)
      setVoltando(i)
      setEntrada(digitados[i])
    } else if (ev.key === 'ArrowDown' && voltando !== null) {
      ev.preventDefault()
      const i = voltando + 1
      setVoltando(i < digitados.length ? i : null)
      setEntrada(i < digitados.length ? digitados[i] : '')
    }
  }

  function recomecar() {
    setHistorico([])
    setEntrada('')
    setVoltando(null)
    aoMudar([])
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-linha bg-white/5 px-4 py-3">
        <div className="min-w-0 flex-1" aria-live="polite">
          {completo ? (
            <p className="font-bold text-menta">Cenário completo. Agora é só enviar a resposta.</p>
          ) : (
            <>
              <p className="text-sm text-apagado">
                Passo {comandos.length + 1} de {cenario.length}
              </p>
              <Markdown texto={passoAtual.objetivo} termos={termos} />
            </>
          )}
        </div>
        <button type="button" className="botao-fantasma" onClick={recomecar}>
          <RotateCcw aria-hidden className="size-4" /> Recomeçar
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-linha-2 bg-fundo font-mono text-[13.5px]">
        <div ref={log} role="log" aria-label="Terminal" className="max-h-80 overflow-y-auto px-4 pt-3">
          {historico.map((l, i) => (
            <div key={i} className="mb-2">
              <p className="break-all whitespace-pre-wrap">
                <span className="text-menta">{l.prompt}</span> {l.comando}
              </p>
              {l.saida && (
                <p className={`break-words whitespace-pre-wrap ${l.tipo === 'erro' ? 'text-alerta' : 'text-suave'}`}>
                  {l.saida}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 px-4 pt-1 pb-3">
          <label htmlFor="comando-terminal" className="sr-only">
            Comando
          </label>
          <span aria-hidden className="flex-none text-menta">
            {prompt}
          </span>
          <input
            id="comando-terminal"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={entrada}
            onChange={(e) => setEntrada(e.target.value)}
            onKeyDown={aoTeclar}
            className="min-h-9 min-w-0 flex-1 bg-transparent text-tinta outline-none placeholder:text-apagado"
            placeholder={completo ? '' : 'digite o comando e aperte Enter'}
          />
        </div>
      </div>
    </div>
  )
}
