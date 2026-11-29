import { readdirSync } from 'node:fs'
import { join, parse } from 'node:path'
import { expect, it } from 'vitest'

/**
 * No Windows e no macOS, `markdown.ts` e `Markdown.tsx` na mesma pasta se confundem na hora do
 * import e o site quebra só nessas máquinas. Este teste pega isso no CI, que roda em Linux.
 */
it('nenhum arquivo de src/ difere de outro só em maiúscula ou extensão', () => {
  const repetidos: string[] = []
  const varrer = (pasta: string) => {
    const vistos = new Map<string, string>()
    for (const item of readdirSync(pasta, { withFileTypes: true })) {
      if (item.isDirectory()) {
        varrer(join(pasta, item.name))
        continue
      }
      const chave = parse(item.name).name.toLowerCase()
      const outro = vistos.get(chave)
      if (outro) repetidos.push(`${join(pasta, outro)} e ${item.name}`)
      vistos.set(chave, item.name)
    }
  }
  varrer(join(import.meta.dirname, '..', 'src'))
  expect(repetidos).toEqual([])
})
