// Confere se o seu teste pega o bug: roda contra o código certo (precisa passar)
// e contra cada versão com bug da pasta mutantes/ (precisa falhar).
//
//   npm run mutacao
import { spawnSync } from 'node:child_process'
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const ALVO = 'src/CartaoItem.tsx'
const TESTE = 'src/CartaoItem.test.tsx'

const rodar = () =>
  spawnSync('npx', ['vitest', 'run', TESTE], { stdio: 'ignore', shell: process.platform === 'win32' }).status

if (rodar() !== 0) {
  console.log(`Os seus testes precisam passar no código certo. Rode: npx vitest run ${TESTE}`)
  process.exit(1)
}
console.log('Os seus testes passam no código certo.')

const original = readFileSync(ALVO)
const sobreviventes = []
try {
  for (const mutante of readdirSync('mutantes').sort()) {
    copyFileSync(`mutantes/${mutante}`, ALVO)
    const pegou = rodar() !== 0
    console.log(pegou ? `  pegou o bug ${mutante}` : `  NÃO pegou o bug ${mutante}`)
    if (!pegou) sobreviventes.push(mutante)
  }
} finally {
  writeFileSync(ALVO, original)
}

if (sobreviventes.length) {
  console.log(`\nFaltam testes para: ${sobreviventes.join(', ')}. Compare ${ALVO} com mutantes/.`)
  process.exit(1)
}
console.log('\nO seu teste pegou o bug.')
