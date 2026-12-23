/** Código com linhas clicáveis, para marcar onde está o problema. */
/** Num diff, linhas adicionadas em verde e removidas em vermelho, como no GitHub. */
function corDaLinha(texto: string, linguagem?: string): string {
  if (linguagem !== 'diff') return ''
  if (texto.startsWith('+')) return 'text-[#7ee2b8]'
  if (texto.startsWith('-')) return 'text-[#ff9f9f]'
  if (texto.startsWith('@@')) return 'text-apagado'
  return ''
}

export function CodigoMarcavel({
  codigo,
  linguagem,
  marcadas,
  aoMudar,
}: {
  codigo: string
  linguagem?: string
  marcadas: number[]
  aoMudar: (linhas: number[]) => void
}) {
  const linhas = codigo.replace(/\n$/, '').split('\n')
  return (
    <div role="group" aria-label="Linhas do código" className="overflow-x-auto rounded-xl bg-lateral py-2 font-mono text-[13.5px]">
      {linhas.map((texto, i) => {
        const n = i + 1
        const marcada = marcadas.includes(n)
        return (
          <button
            key={n}
            type="button"
            aria-pressed={marcada}
            aria-label={`Linha ${n}`}
            onClick={() => aoMudar(marcada ? marcadas.filter((x) => x !== n) : [...marcadas, n].sort((a, b) => a - b))}
            // Marcar é escolher, não errar: destaque neutro com a barra à esquerda, como o item ativo do menu.
            className={`flex w-full gap-4 px-3 text-left whitespace-pre disabled:cursor-default ${
              marcada ? 'bg-front/15 shadow-[inset_3px_0_0_var(--color-front)]' : 'enabled:hover:bg-white/5'
            }`}
          >
            <span className={`w-6 flex-none text-right select-none ${marcada ? 'text-tinta' : 'text-apagado'}`}>{n}</span>
            <span className={corDaLinha(texto, linguagem)}>{texto || ' '}</span>
          </button>
        )
      })}
    </div>
  )
}
