/**
 * Desafios em SQL: as consultas do bixo rodam num SQLite em memória, pelo módulo sqlite3 do
 * Python do Pyodide. Reaproveita o worker do Python (python/rodarPython.ts): só muda o harness.
 *
 * O código do bixo é dividido em seções pelos comentários `-- 1.`, `-- 2.`, e cada seção tem uma
 * consulta. Cada consulta roda num banco novo, criado pelo `banco(...)` do arquivo de testes, então
 * um DELETE numa consulta não muda o resultado da outra. O resultado de cada uma aparece no console.
 *
 * Formato do arquivo de testes (Python):
 *
 *   banco("""
 *   CREATE TABLE itens (id INTEGER PRIMARY KEY, nome TEXT, preco NUMERIC);
 *   INSERT INTO itens VALUES (1, 'Caneta', 2.5);
 *   """)
 *
 *   @teste("1. Os itens mais caros primeiro")
 *   def _():
 *       assert resultado(1) == [("Caneta", 2.5)], "A consulta 1 devolveu outras linhas."
 *
 * Disponíveis nos testes: banco(sql), resultado(n) (lista de tuplas), colunas(n), teste e perto.
 */
export const HARNESS_SQL = String.raw`
import builtins, json, re, sqlite3

_TEXTO = open("/home/pyodide/desafio.py", encoding="utf-8").read()
_MARCA = re.compile(r"^\s*--\s*(\d+)\s*[.)]", re.MULTILINE)
_LIMITE_NO_CONSOLE = 10


def _sem_comentarios(sql):
    return "\n".join(l for l in sql.splitlines() if not l.strip().startswith("--")).strip()


def _secoes(texto):
    """Divide pelas marcas -- 1., -- 2. Sem marca nenhuma, o texto inteiro é a consulta 1."""
    marcas = list(_MARCA.finditer(texto))
    if not marcas:
        return {1: _sem_comentarios(texto)}
    fins = [m.start() for m in marcas[1:]] + [len(texto)]
    return {int(m.group(1)): _sem_comentarios(texto[m.start():fim]) for m, fim in zip(marcas, fins)}


_CONSULTAS = _secoes(_TEXTO)
_SETUP = [""]


class _ErroNaConsulta(Exception):
    pass


def banco(sql):
    _SETUP[0] = sql


def _rodar(n):
    sql = _CONSULTAS.get(n, "").strip().rstrip(";").strip()
    if not sql:
        raise _ErroNaConsulta(f"Falta a consulta {n}.")
    conexao = sqlite3.connect(":memory:")
    try:
        conexao.executescript(_SETUP[0])
        try:
            cursor = conexao.execute(sql)
        except sqlite3.ProgrammingError:
            raise _ErroNaConsulta(f"Na consulta {n}, escreva um comando só.")
        except sqlite3.Error as e:
            raise _ErroNaConsulta(f"A consulta {n} deu erro: {e}")
        linhas = cursor.fetchall()
        nomes = [c[0] for c in cursor.description] if cursor.description else []
        return nomes, linhas
    finally:
        conexao.close()


def resultado(n):
    try:
        return _rodar(n)[1]
    except _ErroNaConsulta as e:
        raise AssertionError(str(e))


def colunas(n):
    try:
        return _rodar(n)[0]
    except _ErroNaConsulta as e:
        raise AssertionError(str(e))


def _tabela(nomes, linhas):
    texto = [[("NULL" if v is None else str(v)) for v in l] for l in linhas[:_LIMITE_NO_CONSOLE]]
    larguras = [max([len(n)] + [len(l[i]) for l in texto]) for i, n in enumerate(nomes)]
    fmt = lambda valores: " | ".join(v.ljust(larguras[i]) for i, v in enumerate(valores)).rstrip()
    saida = [fmt(nomes), "-+-".join("-" * w for w in larguras)] + [fmt(l) for l in texto]
    if len(linhas) > _LIMITE_NO_CONSOLE:
        saida.append(f"... e mais {len(linhas) - _LIMITE_NO_CONSOLE} linhas")
    saida.append(f"({len(linhas)} {'linha' if len(linhas) == 1 else 'linhas'})")
    return saida


def teste(nome):
    def registrar(fn):
        _testes.append((nome, fn))
        return fn
    return registrar


def perto(a, b, tolerancia=0.01):
    return abs(a - b) <= tolerancia


builtins.teste = teste
builtins.perto = perto
builtins.banco = banco
builtins.resultado = resultado
builtins.colunas = colunas
_testes = []
_resultados = []

try:
    exec(compile(CODIGO_TESTES, "testes.py", "exec"), {"__name__": "testes"})
except BaseException as e:
    _resultados.append({"nome": "Os testes carregaram", "passou": False, "erro": f"{type(e).__name__}: {e}"})
    _testes = []

_erros = []
for _n in sorted(_CONSULTAS):
    if not _CONSULTAS[_n].strip():
        continue
    print(f"-- Consulta {_n}")
    try:
        _nomes, _linhas = _rodar(_n)
        for _l in (_tabela(_nomes, _linhas) if _nomes else ["(o comando não devolve linhas)"]):
            print(_l)
    except _ErroNaConsulta as e:
        print(str(e))
        _erros.append(str(e))
    print()

if _erros:
    _resultados.append({"nome": NOME_ERRO_DO_CODIGO, "passou": False, "erro": _erros[0]})

for _nome, _fn in _testes:
    try:
        _fn()
        _resultados.append({"nome": _nome, "passou": True})
    except AssertionError as e:
        _resultados.append({"nome": _nome, "passou": False, "erro": str(e) or "Um assert falhou nos testes."})
    except BaseException as e:
        _resultados.append({"nome": _nome, "passou": False, "erro": f"{type(e).__name__}: {e}"})

json.dumps(_resultados)
`
