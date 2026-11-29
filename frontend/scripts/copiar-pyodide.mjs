// Copia o Pyodide (Python no navegador) para public/editor/pyodide, de onde o editor dos
// desafios em Python o carrega. Roda no `npm run runtime`, depois do build do runtime do React.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const origem = dirname(require.resolve('pyodide/package.json'))
const destino = join(import.meta.dirname, '..', 'public', 'editor', 'pyodide')
mkdirSync(destino, { recursive: true })
for (const arquivo of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  copyFileSync(join(origem, arquivo), join(destino, arquivo))
}
