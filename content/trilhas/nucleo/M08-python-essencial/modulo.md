---
id: nucleo.M08
titulo: Python essencial
trilha: nucleo
ordem: 8
semana: "1º bim · S7"
duracao_min: 120
termos: [python, indentacao, lista, dicionario, list-comprehension, f-string, type-hint, classe, excecao, uv, ambiente-virtual, pyproject-toml, lockfile]
---

Ao final deste módulo, você vai conseguir:

1. Escrever Python com variáveis, condicionais, laços, funções, listas e dicionários.
2. Traduzir um trecho simples de JS para Python.
3. Usar type hints, que o FastAPI e o Pydantic vão usar.
4. Criar um projeto com `uv`, instalar dependências e rodar um script.
5. Tratar erros com `try` e `except`.

## Por que Python no back

O back da Comp é em [[python|Python]]. Três motivos: o FastAPI (M09) é rápido de escrever e já valida os dados; o ecossistema de dados e de IA (M17) é todo em Python; e o código é fácil de ler, o que importa quando outra pessoa vai mexer no que você escreveu.

Você já sabe programar em JavaScript. Este módulo é uma tradução: a lógica é a mesma, muda a escrita.

## JS e Python lado a lado

| JavaScript | Python |
|---|---|
| `const x = 1` | `x = 1` |
| `true`, `false`, `null` | `True`, `False`, `None` |
| `===`, `!==` | `==`, `!=` |
| `&&`, `\|\|`, `!` | `and`, `or`, `not` |
| `// comentário` | `# comentário` |
| `console.log(x)` | `print(x)` |
| array `[1, 2]` | [[lista]] `[1, 2]` |
| `lista.length` | `len(lista)` |
| `lista.push(x)` | `lista.append(x)` |
| objeto `{ nome: 'Ana' }` | [[dicionario]] `{"nome": "Ana"}` |
| `obj.nome` | `d["nome"]` |
| `` `Olá, ${nome}` `` | [[f-string]] `f"Olá, {nome}"` |

A maior diferença é visual. Em Python, não há chaves nem ponto e vírgula: o bloco é definido pela [[indentacao|indentação]], 4 espaços por nível. Indentar errado não é feio, é erro.

```python
idade = 20
if idade >= 18:
    print("pode votar")
elif idade >= 16:
    print("pode, se quiser")
else:
    print("ainda não")

for nome in ["Ana", "Bia"]:
    print(nome)

for i in range(3):  # 0, 1, 2
    print(i)
```

O `map` e o `filter` do JS viram uma [[list-comprehension|list comprehension]]:

```python
precos = [10, 25, 4]

# JS: precos.map((p) => p * 2)
dobro = [p * 2 for p in precos]

# JS: precos.filter((p) => p > 5)
caros = [p for p in precos if p > 5]
```

E o dicionário é o objeto do Python. As chaves vão entre aspas, e a leitura é com colchetes:

```python
item = {"nome": "Caneta", "preco": 2.5}
item["preco"]            # 2.5
item.get("cor")          # None, sem erro
item.get("cor", "azul")  # "azul", o padrão

for chave, valor in item.items():
    print(chave, valor)
```

`item["cor"]`, com uma chave que não existe, dá `KeyError`. O `.get` devolve `None` (ou o padrão) em vez de quebrar.

## Funções e type hints

```python
def saudacao(nome: str, animado: bool = False) -> str:
    fim = "!" if animado else "."
    return f"Olá, {nome}{fim}"

saudacao("Ana")                # "Olá, Ana."
saudacao("Ana", animado=True)  # "Olá, Ana!"
```

O `: str` e o `-> str` são [[type-hint|type hints]]. Eles **não mudam** o que o Python executa: `saudacao(42)` roda do mesmo jeito. Quem usa é o editor, que avisa do erro antes de rodar, e o FastAPI, que lê os hints para validar o que chega na API (M09).

| Hint | Quer dizer |
|---|---|
| `int`, `float`, `str`, `bool` | Número inteiro, número com vírgula, texto, verdadeiro ou falso |
| `list[str]` | Lista de textos |
| `dict[str, int]` | Dicionário de texto para inteiro |
| `str \| None` | Texto ou nada |

## Classes, só o necessário

Uma [[classe]] é um molde para criar objetos com os mesmos campos. Você vai ver muitas no M09, porque os modelos do Pydantic são classes. Para guardar dados, a `@dataclass` escreve o construtor por você:

```python
from dataclasses import dataclass

@dataclass
class Item:
    nome: str
    preco: float
    quantidade: int = 1

    def subtotal(self) -> float:
        return self.preco * self.quantidade

caneta = Item("Caneta", 2.5, quantidade=4)
caneta.subtotal()  # 10.0
```

O `self` é o próprio objeto, como o `this` do JS, mas escrito sempre.

## Erros

Quando algo dá errado, o Python levanta uma [[excecao|exceção]]. O `try`/`except` trata:

```python
def ler_idade(texto: str) -> int | None:
    try:
        return int(texto)
    except ValueError:
        return None

ler_idade("20")   # 20
ler_idade("abc")  # None
```

Capture a exceção **específica** (`ValueError`, `KeyError`). Um `except:` sozinho, ou `except Exception:`, engole qualquer erro, até um bug seu de digitação, e esconde o problema.

Para avisar que algo está errado no seu código, use `raise`:

```python
def sacar(saldo: float, valor: float) -> float:
    if valor > saldo:
        raise ValueError("saldo insuficiente")
    return saldo - valor
```

## Projeto com uv

O [[uv]] cria o projeto, instala as dependências e roda o código. Na Comp, todo projeto Python usa ele:

```bash
uv init resumo-carrinho
cd resumo-carrinho
uv add httpx          # instala e anota a dependência
uv run main.py        # roda com as dependências certas
```

| Arquivo | Para quê |
|---|---|
| [[pyproject-toml]] | O nome do projeto, a versão do Python e as dependências. É o `package.json` do Python |
| `uv.lock` | O [[lockfile]]: a versão exata de cada dependência, para todo mundo instalar igual |
| `.venv/` | O [[ambiente-virtual]], onde as dependências ficam instaladas. Fica fora do Git |

O `.venv` é como o `node_modules`: pesado, recriado com `uv sync` a partir do `pyproject.toml` e do `uv.lock`. Por isso vai para o `.gitignore`, e os outros dois vão para o Git.

## Exemplo comentado: o carrinho do M04 em Python

A função do M04:

```js
const totalDoCarrinho = (itens) =>
  itens.reduce((t, i) => t + i.preco * i.quantidade, 0)
```

Em Python, com type hints:

```python
def total_do_carrinho(itens: list[dict]) -> float:
    return sum(
        i["preco"] * i["quantidade"] for i in itens
    )
```

Repare nos nomes: em Python, funções e variáveis usam `snake_case` (`total_do_carrinho`), e não `camelCase`.

Agora um script que lê um arquivo JSON e imprime um resumo:

```python
# main.py
import json
from pathlib import Path


def total_do_carrinho(itens: list[dict]) -> float:
    return sum(
        i["preco"] * i["quantidade"] for i in itens
    )


def main() -> None:
    try:
        texto = Path("carrinho.json").read_text()
    except FileNotFoundError:
        print("Não achei o carrinho.json.")
        return

    itens = json.loads(texto)
    for i in itens:
        sub = i["preco"] * i["quantidade"]
        print(f"{i['nome']:<12} {sub:>8.2f}")
    total = total_do_carrinho(itens)
    print(f"{'Total':<12} {total:>8.2f}")


if __name__ == "__main__":
    main()
```

- `json.loads` é o `JSON.parse` do Python, e `json.dumps` é o `JSON.stringify`.
- Dentro da f-string, `:<12` alinha à esquerda em 12 casas, e `:>8.2f` alinha à direita com duas casas decimais.
- O `if __name__ == "__main__"` faz o `main()` rodar só quando o arquivo é executado, e não quando outro arquivo o importa.

```
$ uv run main.py
Caneta           10.00
Caderno          24.00
Total            34.00
```

## Cuidado de segurança

:::seguranca
Nunca use `eval()` ou `exec()` com texto que veio de fora. Eles executam o texto como código Python: quem manda `__import__("os").system("...")` roda o que quiser no seu servidor.

E instale dependências com `uv add`, conferindo o nome no site do pacote (pypi.org). Existem pacotes falsos com nomes quase iguais aos verdadeiros, esperando um erro de digitação.
:::
