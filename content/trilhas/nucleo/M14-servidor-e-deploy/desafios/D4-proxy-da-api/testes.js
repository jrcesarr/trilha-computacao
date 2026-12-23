// A configuração do bixo chega como texto, em `codigo`. Nada roda: os testes leem o texto.

// Lê a configuração do nginx: diretivas terminam em ; e blocos ficam entre { }.
function analisar(texto) {
  const raiz = { filhos: [] }
  const pilha = [raiz]
  let atual = ''
  let linha = 1
  let inicio = 1
  for (const l of texto.split('\n')) {
    for (const c of l.replace(/#.*/, '') + '\n') {
      if (!atual.trim() && c.trim()) inicio = linha
      if (c === ';' || c === '{') {
        const partes = atual.trim().split(/\s+/).filter(Boolean)
        if (!partes.length) throw new Error(`Tem um ${c} sozinho na linha ${linha}.`)
        const no = { nome: partes[0], args: partes.slice(1), linha: inicio }
        pilha[pilha.length - 1].filhos.push(no)
        if (c === '{') {
          no.filhos = []
          pilha.push(no)
        }
        atual = ''
      } else if (c === '}') {
        if (atual.trim()) throw new Error(`Falta um ; no fim da linha ${inicio}: "${atual.trim()}".`)
        if (pilha.length === 1) throw new Error(`Tem um } sobrando na linha ${linha}.`)
        pilha.pop()
        atual = ''
      } else {
        atual += c
      }
    }
    linha++
  }
  if (atual.trim()) throw new Error(`Falta um ; no fim da linha ${inicio}: "${atual.trim()}".`)
  if (pilha.length > 1) throw new Error(`Falta fechar com } o bloco ${pilha[pilha.length - 1].nome} da linha ${pilha[pilha.length - 1].linha}.`)
  conferirArgumentos(raiz)
  return raiz
}

// Quantos argumentos cada diretiva deste arquivo aceita. Um ; esquecido junta duas diretivas numa só.
const ARGUMENTOS = { proxy_pass: [1, 1], proxy_set_header: [2, 2], listen: [1, 3], server_name: [1, 10] }

function conferirArgumentos(bloco) {
  for (const n of bloco.filhos) {
    if (n.filhos) {
      if (n.nome === 'location' && n.args.length !== 1) throw new Error(`O location da linha ${n.linha} precisa de um caminho só, como location /api/ {.`)
      conferirArgumentos(n)
      continue
    }
    const limite = ARGUMENTOS[n.nome]
    if (limite && (n.args.length < limite[0] || n.args.length > limite[1])) {
      const juntas = n.args.find((a) => a in ARGUMENTOS)
      throw new Error(
        juntas
          ? `Falta um ; no fim do ${n.nome} da linha ${n.linha}: ele ficou junto com o ${juntas} de baixo.`
          : `O ${n.nome} da linha ${n.linha} está com ${n.args.length} valores, e o certo é ${limite[0]}.`,
      )
    }
  }
}

function arvore() {
  try {
    return analisar(codigo)
  } catch {
    throw new Error('Arrume primeiro a configuração: veja o teste "A configuração está bem formada".')
  }
}

function servidor() {
  const s = arvore().filhos.find((n) => n.nome === 'server' && n.filhos)
  esperar(s, 'Não achei o bloco server { ... }. Ele precisa continuar em volta de tudo.')
  return s
}

function blocoDa(caminho) {
  return servidor().filhos.find((n) => n.nome === 'location' && n.filhos && n.args[0] === caminho)
}

function diretivas(bloco, nome) {
  return bloco.filhos.filter((n) => n.nome === nome && !n.filhos)
}

function blocoDaApi() {
  const api = blocoDa('/api/')
  if (!api && blocoDa('/api')) {
    throw new Error('Use location /api/, com a barra no fim. Sem ela, /api/itens chegaria na API como //itens.')
  }
  const foraDoServer = arvore().filhos.some((n) => n.nome === 'location')
  esperar(!(!api && foraDoServer), 'O location precisa ficar dentro do bloco server, antes do } que fecha o server.')
  esperar(api, 'Não achei um bloco location /api/ { ... } dentro do server.')
  return api
}

function proxyPassDaApi() {
  const pp = diretivas(blocoDaApi(), 'proxy_pass')
  esperar(pp.length === 1, pp.length ? 'Tem mais de um proxy_pass no bloco da API.' : 'Falta o proxy_pass no bloco da API.')
  return pp[0].args.join(' ')
}

teste('A configuração está bem formada', () => {
  try {
    analisar(codigo)
  } catch (e) {
    esperar(false, e.message)
  }
})

teste('Tem um bloco location /api/ dentro do server', () => {
  blocoDaApi()
})

teste('Repassa para a API na porta 8000 da própria VM', () => {
  const destino = proxyPassDaApi()
  esperar(!destino.startsWith('https://'), 'Dentro da VM, a API fala http. O HTTPS fica só no nginx, de frente para a internet.')
  const m = destino.match(/^http:\/\/([^/:]+)(?::(\d+))?/)
  esperar(m, `O proxy_pass precisa de um endereço como http://127.0.0.1:8000/, e está ${destino}.`)
  esperar(
    m[1] === '127.0.0.1' || m[1] === 'localhost',
    `A API está na própria VM, publicada só em 127.0.0.1. Use http://127.0.0.1, e não ${m[1]}.`,
  )
  esperar(m[2] === '8000', `A API escuta a porta 8000, e o proxy_pass está mandando para ${m[2] ? 'a ' + m[2] : 'a porta padrão, a 80'}.`)
})

teste('Tira o /api/ do caminho antes de repassar', () => {
  const destino = proxyPassDaApi()
  esperar(
    /^http:\/\/[^/]+\/$/.test(destino),
    `Com proxy_pass ${destino}, o pedido /api/itens chega na API como /api/itens, e ela responde 404. Ponha uma barra no fim: http://127.0.0.1:8000/.`,
  )
})

teste('Conta para a API o domínio pedido e o IP de quem pediu', () => {
  const cabecalhos = diretivas(blocoDaApi(), 'proxy_set_header').map((d) => d.args.join(' '))
  esperar(cabecalhos.includes('Host $host'), 'Falta o proxy_set_header Host $host; no bloco da API.')
  esperar(
    cabecalhos.includes('X-Real-IP $remote_addr') || cabecalhos.includes('X-Forwarded-For $proxy_add_x_forwarded_for'),
    'Falta passar o IP de quem pediu: proxy_set_header X-Real-IP $remote_addr; no bloco da API.',
  )
})

teste('O front continua em location /, na 8080', () => {
  const front = blocoDa('/')
  esperar(front, 'O bloco location / do front sumiu. Ele precisa continuar lá.')
  const pp = diretivas(front, 'proxy_pass').map((d) => d.args.join(' '))
  esperar(pp.length === 1 && /^http:\/\/(127\.0\.0\.1|localhost):8080\/?$/.test(pp[0]), 'O location / precisa continuar repassando para http://127.0.0.1:8080.')
})
