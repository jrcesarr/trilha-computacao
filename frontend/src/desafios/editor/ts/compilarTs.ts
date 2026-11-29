/**
 * O compilador do TypeScript no navegador, para os desafios de TS e React (seção 6 da especificação).
 *
 * Fica num módulo carregado só quando um desafio em TS abre: o compilador e as bibliotecas pesam
 * alguns MB. O TypeScript 7 do projeto é nativo e não roda no navegador, por isso a versão 6
 * (a última em JavaScript) entra com outro nome: `typescript-navegador`.
 */
import ts from 'typescript-navegador'
import mensagensPtBr from 'typescript-navegador/lib/pt-br/diagnosticMessages.generated.json'
import reactMinimo from './react-minimo.d.ts.txt?raw'

const LIBS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('/node_modules/typescript-navegador/lib/lib.{es5,es20*,decorators*}.d.ts', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).map(([caminho, texto]) => [caminho.slice(caminho.lastIndexOf('/') + 1), texto]),
)

// Mensagens de erro em português, as mesmas do VS Code configurado em pt-BR.
;(ts as unknown as { setLocalizedDiagnosticMessages(m: unknown): void }).setLocalizedDiagnosticMessages(mensagensPtBr)

export const ARQUIVO_DO_BIXO = '/desafio.tsx'
const ARQUIVO_REACT = '/react-minimo.d.ts'

const OPCOES: ts.CompilerOptions = {
  strict: true,
  target: ts.ScriptTarget.ES2022,
  lib: ['lib.es2022.d.ts'],
  module: ts.ModuleKind.CommonJS,
  jsx: ts.JsxEmit.ReactJSX,
  esModuleInterop: true,
  skipLibCheck: true,
  types: [],
  noEmitOnError: false,
}

export interface ErroTs {
  linha: number
  mensagem: string
}

export interface Compilado {
  js: string
  jsTestes: string
  erros: ErroTs[]
}

function host(codigo: string): ts.CompilerHost {
  const arquivos: Record<string, string> = { [ARQUIVO_DO_BIXO]: codigo, [ARQUIVO_REACT]: reactMinimo }
  const ler = (nome: string) => arquivos[nome] ?? LIBS[nome.replace(/^\//, '')]
  return {
    getSourceFile: (nome, versao) => {
      const texto = ler(nome)
      return texto === undefined ? undefined : ts.createSourceFile(nome, texto, versao)
    },
    getDefaultLibFileName: () => '/lib.es2022.d.ts',
    getDefaultLibLocation: () => '/',
    writeFile: () => {},
    getCurrentDirectory: () => '/',
    getCanonicalFileName: (nome) => nome,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: (nome) => ler(nome) !== undefined,
    readFile: ler,
    getDirectories: () => [],
  }
}

/** Confere os tipos do código do bixo e transpila o código e os testes para CommonJS. */
export function compilar(codigo: string, testes: string): Compilado {
  const programa = ts.createProgram([ARQUIVO_DO_BIXO, ARQUIVO_REACT], OPCOES, host(codigo))
  const arquivo = programa.getSourceFile(ARQUIVO_DO_BIXO)
  const erros = ts
    .getPreEmitDiagnostics(programa, arquivo)
    .filter((d) => d.file?.fileName === ARQUIVO_DO_BIXO)
    .map((d) => ({
      linha: d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : 0,
      mensagem: ts.flattenDiagnosticMessageText(d.messageText, ' '),
    }))

  const transpilar = (fonte: string, nome: string) =>
    ts.transpileModule(fonte, { compilerOptions: OPCOES, fileName: nome }).outputText
  return { js: transpilar(codigo, 'desafio.tsx'), jsTestes: transpilar(testes, 'testes.tsx'), erros }
}
