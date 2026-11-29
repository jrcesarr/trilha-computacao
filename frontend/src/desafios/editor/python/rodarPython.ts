/**
 * Desafios em Python: o Pyodide (Python compilado para WebAssembly) roda dentro do iframe isolado.
 *
 * O iframe não tem origem própria (sandbox sem allow-same-origin), então não consegue importar
 * módulos nem baixar o .wasm do site, que exigiriam CORS. Por isso quem baixa o Pyodide é a página
 * (mesma origem, com cache do navegador), e os arquivos entram no iframe por postMessage: o
 * carregador vira um módulo em blob: e o fetch do .wasm e da biblioteca padrão é atendido ali mesmo.
 * O Python roda num worker dentro do iframe, para um laço infinito não travar a aba.
 *
 * Formato do arquivo de testes (Python):
 *
 *   from desafio import total_do_carrinho
 *
 *   @teste("Soma preço vezes quantidade")
 *   def _():
 *       assert total_do_carrinho([{"preco": 10, "quantidade": 2}]) == 20, "Para 2 itens de 10, deu outro valor."
 *
 * Disponíveis nos testes: o decorador teste(nome) e perto(a, b, tolerancia=0.01).
 */

export const PEDE_PYODIDE = 'trilha-pede-pyodide'
export const PYODIDE_PRONTO = 'trilha-pyodide-pronto'
const ENTREGA_PYODIDE = 'trilha-pyodide'

export interface AtivosPyodide {
  carregador: string
  asm: string
  wasm: ArrayBuffer
  stdlib: ArrayBuffer
  trava: string
}

let ativos: Promise<AtivosPyodide> | null = null

/** Baixa o Pyodide uma vez por página (uns 13 MB, a maior parte em cache depois da primeira vez). */
export function carregarAtivos(): Promise<AtivosPyodide> {
  ativos ??= (async () => {
    const base = `${window.location.origin}/editor/pyodide/`
    const baixar = async (nome: string) => {
      const r = await fetch(base + nome)
      if (!r.ok) throw new Error(`Não deu para baixar o Python (${nome}: ${r.status}).`)
      return r
    }
    const [carregador, asm, wasm, stdlib, trava] = await Promise.all([
      baixar('pyodide.mjs').then((r) => r.text()),
      baixar('pyodide.asm.mjs').then((r) => r.text()),
      baixar('pyodide.asm.wasm').then((r) => r.arrayBuffer()),
      baixar('python_stdlib.zip').then((r) => r.arrayBuffer()),
      baixar('pyodide-lock.json').then((r) => r.text()),
    ])
    return { carregador, asm, wasm, stdlib, trava }
  })()
  // Se falhou (rede), a próxima tentativa baixa de novo.
  ativos.catch(() => {
    ativos = null
  })
  return ativos
}

/** Responde ao pedido do iframe com os arquivos do Pyodide. */
export async function entregarAtivos(destino: Window, nonce: string): Promise<void> {
  const a = await carregarAtivos()
  destino.postMessage({ tipo: ENTREGA_PYODIDE, nonce, ...a }, '*')
}

/** Roda dentro do Pyodide: carrega o código do bixo como o módulo `desafio` e roda os testes. */
export const HARNESS_PYTHON = String.raw`
import builtins, json, sys, traceback

sys.path.insert(0, "/home/pyodide")
sys.modules.pop("desafio", None)


def _linha(e, arquivo):
    if isinstance(e, SyntaxError) and (e.filename or "").endswith(arquivo):
        return e.lineno
    for quadro in reversed(traceback.extract_tb(e.__traceback__)):
        if quadro.filename.endswith(arquivo):
            return quadro.lineno
    return None


def _descrever(e):
    if isinstance(e, SyntaxError):
        texto = f"{type(e).__name__}: {e.msg}"
    else:
        texto = f"{type(e).__name__}: {e}" if str(e) else type(e).__name__
    linha = _linha(e, "desafio.py")
    return f"{texto} (linha {linha} do seu código)" if linha else texto


def teste(nome):
    def registrar(fn):
        _testes.append((nome, fn))
        return fn
    return registrar


def perto(a, b, tolerancia=0.01):
    return abs(a - b) <= tolerancia


builtins.teste = teste
builtins.perto = perto
_testes = []
_resultados = []

try:
    import desafio  # noqa: F401
    _carregou = True
except BaseException as e:
    _carregou = False
    _resultados.append({"nome": NOME_ERRO_DO_CODIGO, "passou": False, "erro": _descrever(e)})

if _carregou:
    try:
        exec(compile(CODIGO_TESTES, "testes.py", "exec"), {"__name__": "testes"})
    except BaseException as e:
        _resultados.append({"nome": "Os testes carregaram", "passou": False, "erro": _descrever(e)})
        _testes = []

for _nome, _fn in _testes:
    try:
        _fn()
        _resultados.append({"nome": _nome, "passou": True})
    except AssertionError as e:
        _msg = str(e) or f"Um assert falhou na linha {_linha(e, 'testes.py')} dos testes."
        _resultados.append({"nome": _nome, "passou": False, "erro": _msg})
    except BaseException as e:
        _resultados.append({"nome": _nome, "passou": False, "erro": _descrever(e)})

json.dumps(_resultados)
`

/**
 * Roda num Web Worker criado dentro do iframe. Num worker, um laço infinito no código do bixo
 * trava só a thread dele: a página continua respondendo, e o relógio dos testes consegue parar tudo.
 */
const WORKER = `
self.onmessage = async (e) => {
  const { a, codigo, testes, nomeErroDoCodigo, harness } = e.data
  const saida = []
  try {
    const comoModulo = (texto) => URL.createObjectURL(new Blob([texto], { type: 'text/javascript' }))
    const buscar = self.fetch.bind(self)
    self.fetch = (alvo, ...resto) => {
      const url = String(alvo instanceof Request ? alvo.url : alvo)
      if (url.endsWith('/pyodide.asm.wasm'))
        return Promise.resolve(new Response(a.wasm, { headers: { 'content-type': 'application/wasm' } }))
      if (url.endsWith('/python_stdlib.zip')) return Promise.resolve(new Response(a.stdlib))
      return buscar(alvo, ...resto)
    }
    // O worker é clássico (um worker de módulo a partir de blob: não abre num iframe sem origem).
    // O Pyodide recusa worker clássico porque usaria importScripts, mas aqui ele recebe tudo
    // pronto (createPyodideModule e o fetch acima). Sem importScripts, ele segue como num de módulo.
    self.importScripts = () => { throw new Error('importScripts não é usado aqui') }
    const { loadPyodide } = await import(comoModulo(a.carregador))
    const criarModulo = (await import(comoModulo(a.asm))).default
    const guardar = (linha) => { if (saida.length < 200) saida.push(linha) }
    const py = await loadPyodide({
      indexURL: 'https://pyodide.invalido/',
      createPyodideModule: criarModulo,
      lockFileContents: JSON.parse(a.trava),
      stdout: guardar,
      stderr: guardar,
    })
    self.postMessage({ pronto: true })
    py.FS.writeFile('/home/pyodide/desafio.py', codigo)
    py.globals.set('CODIGO_TESTES', testes)
    py.globals.set('NOME_ERRO_DO_CODIGO', nomeErroDoCodigo)
    self.postMessage({ resultados: JSON.parse(py.runPython(harness)), console: saida })
  } catch (erro) {
    self.postMessage({ resultados: [{ nome: 'O Python carregou', passou: false, erro: String((erro && erro.message) || erro) }], console: saida })
  }
}`

/**
 * O documento do iframe: pede o Pyodide à página e o entrega a um worker, que roda os testes.
 * O `harness` é o programa que roda os testes: o do Python, ou o do SQL (sql/harnessSql.ts).
 */
export function documentoPython(
  codigo: string,
  testes: string,
  nonce: string,
  tipoMensagem: string,
  nomeErroDoCodigo: string,
  harness: string = HARNESS_PYTHON,
): string {
  const js = `
(() => {
  const nonce = ${JSON.stringify(nonce)}
  const avisar = (dados) => parent.postMessage({ ...dados, nonce }, '*')
  const enviar = (resultados, console) => avisar({ tipo: ${JSON.stringify(tipoMensagem)}, resultados, console })
  addEventListener('message', (e) => {
    if (e.source !== parent || !e.data || e.data.tipo !== ${JSON.stringify(ENTREGA_PYODIDE)} || e.data.nonce !== nonce) return
    const trabalhador = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(WORKER)}], { type: 'text/javascript' })))
    trabalhador.onmessage = (m) => {
      if (m.data.pronto) avisar({ tipo: ${JSON.stringify(PYODIDE_PRONTO)} })
      else enviar(m.data.resultados, m.data.console)
    }
    trabalhador.onerror = (m) => enviar([{ nome: 'O Python carregou', passou: false, erro: String(m.message || 'erro no worker') }], [])
    trabalhador.postMessage({
      a: e.data,
      codigo: ${JSON.stringify(codigo)},
      testes: ${JSON.stringify(testes)},
      nomeErroDoCodigo: ${JSON.stringify(nomeErroDoCodigo)},
      harness: ${JSON.stringify(harness)},
    })
  })
  avisar({ tipo: ${JSON.stringify(PEDE_PYODIDE)} })
})()`
  return `<!doctype html>\n<html lang="pt-BR">\n<head><meta charset="utf-8" /></head>\n<body>\n<script>${js.replace(/<\/(script)/gi, '<\\/$1')}</script>\n</body>\n</html>\n`
}
