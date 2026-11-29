import { describe, expect, it } from 'vitest'
import { montarDocumento, NOME_ERRO_DE_TIPO } from './rodarTestes'

describe('montarDocumento', () => {
  it('em html, põe o código do bixo primeiro (antes dele, o navegador sairia do modo padrão)', () => {
    const doc = montarDocumento('<main>oi</main>', "teste('a', () => {})", 'n-123')
    expect(doc.startsWith('<main>oi</main>')).toBe(true)
    expect(doc).toContain("teste('a', () => {})")
    expect(doc).toContain('"n-123"')
    expect(doc.trimEnd().endsWith('</script>')).toBe(true)
  })

  it('um </script> dentro dos testes não fecha a tag antes da hora', () => {
    const doc = montarDocumento('', "const s = '</script>'", 'n')
    // Dois scripts: o preparo e os testes. O do texto não conta.
    expect(doc.match(/<\/script>/g)).toHaveLength(2)
    expect(doc).toContain("'<\\/script>'")
  })

  it('em js, roda o código do bixo num script próprio, dentro da página do desafio, e sabe em que linha ele começa', () => {
    const pagina = '<!doctype html>\n<body>\n<ul id="lista"></ul>\n</body>'
    const doc = montarDocumento('const a = 1\nfalhar()', "teste('a', () => {})", 'n', 'js', pagina)
    expect(doc.startsWith(pagina)).toBe(true)
    const linhas = doc.split('\n')
    const inicio = linhas.indexOf('const a = 1') + 1 // contando a partir de 1, como o navegador
    expect(doc).toContain(`const linhaDoCodigo = ${inicio}`)
    expect(doc.indexOf('const a = 1')).toBeLessThan(doc.indexOf("teste('a'"))
  })

  it('em js sem página, usa uma página em branco', () => {
    expect(montarDocumento('x', '', 'n', 'js').startsWith('<!doctype html>')).toBe(true)
  })

  it('em ts, carrega o React do próprio site e entrega o código do bixo aos testes pelo require', () => {
    const ts = { js: 'exports.Oi = 1', jsTestes: "teste('a', () => {})", errosDeTipo: [], origem: 'https://trilha.test' }
    const doc = montarDocumento('', '', 'n', 'ts', null, ts)
    expect(doc).toContain('<script src="https://trilha.test/editor/runtime-react.js"></script>')
    expect(doc).toContain("window.__trilha.modulos['./desafio']")
    expect(doc.indexOf('exports.Oi = 1')).toBeLessThan(doc.indexOf("teste('a'"))
    expect(doc).toContain(`"nome":"${NOME_ERRO_DE_TIPO}","passou":true`)
  })

  it('em ts, um erro de tipo vira um teste que falha, com a lista de erros', () => {
    const ts = { js: '', jsTestes: '', errosDeTipo: ['Linha 2: erro'], origem: '' }
    const doc = montarDocumento('', '', 'n', 'ts', null, ts)
    expect(doc).toContain('"passou":false,"erro":"Linha 2: erro"')
  })

  it('em ts, não aceita código sem compilar', () => {
    expect(() => montarDocumento('x', '', 'n', 'ts')).toThrow()
  })

  it('em python, o documento pede o Pyodide à página e leva o código e os testes como texto', () => {
    const doc = montarDocumento('print("</script>")', '@teste("a")\ndef _():\n    pass', 'n-py', 'python')
    expect(doc.startsWith('<!doctype html>')).toBe(true)
    expect(doc).toContain('trilha-pede-pyodide')
    expect(doc).toContain('"n-py"')
    // Só o script do próprio documento fecha; o </script> do código do bixo vai escapado.
    expect(doc.match(/<\/script>/g)).toHaveLength(1)
    expect(doc).toContain('new Worker(')
  })

  it('em sql, usa o mesmo Pyodide com o harness das consultas', () => {
    const doc = montarDocumento('-- 1.\nSELECT 1;', 'banco("")', 'n-sql', 'sql')
    expect(doc).toContain('trilha-pede-pyodide')
    expect(doc).toContain('sqlite3')
    expect(doc).not.toContain('import desafio')
    expect(montarDocumento('print(1)', '', 'n', 'python')).toContain('import desafio')
  })

  it('em texto, o arquivo do bixo vira uma string para os testes, e nunca roda', () => {
    const conf = 'location /api/ {\n  proxy_pass http://127.0.0.1:8000/;\n}\n</script><script>alert(1)'
    const doc = montarDocumento(conf, "teste('a', () => esperar(codigo.includes('proxy_pass'), 'x'))", 'n', 'texto')
    expect(doc.startsWith('<!doctype html>')).toBe(true)
    expect(doc).toContain('window.codigo = "location /api/ {\\n')
    // Preparo, texto e testes: o </script> do bixo vai escapado dentro da string.
    expect(doc.match(/<\/script>/g)).toHaveLength(3)
    expect(doc.indexOf('window.codigo')).toBeLessThan(doc.indexOf("teste('a'"))
  })
})
