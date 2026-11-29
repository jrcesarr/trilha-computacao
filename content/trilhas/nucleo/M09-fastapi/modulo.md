---
id: nucleo.M09
titulo: FastAPI
trilha: nucleo
ordem: 9
semana: "1º bim · S7"
duracao_min: 210
termos: [framework, decorador, uvicorn, openapi, parametro-de-caminho, pydantic, schema, validacao, injecao-de-dependencia, middleware, request-id, service]
---

Ao final deste módulo, você vai conseguir:

1. Criar uma API com FastAPI e rodar na sua máquina.
2. Criar rotas com parâmetros de caminho, de query e corpo.
3. Validar a entrada e a saída com modelos Pydantic.
4. Devolver os status certos e tratar erros com `HTTPException`.
5. Usar injeção de dependência com `Depends`.
6. Explicar o que é um middleware e escrever um simples.
7. Organizar o projeto em pastas: rotas, schemas e services.

## O que é um framework web

No M07, você viu a conversa do HTTP: chega uma [[requisicao|requisição]] com método, caminho, headers e corpo, e sai uma [[resposta]] com status, headers e corpo. Escrever isso na mão, lendo bytes de uma conexão, daria muito trabalho.

O FastAPI faz essa parte. Ele recebe a requisição, descobre qual função sua cuida daquele caminho, chama a função com os dados já lidos e transforma o que ela devolve em resposta JSON.

Essa é a diferença entre biblioteca e [[framework]]. Uma biblioteca, você chama quando precisa, como o `json.loads`. Um framework chama você: você escreve as funções, e ele decide quando rodar cada uma. O React, do M05, também é um framework nesse sentido.

## Primeira API

Crie o projeto com o `uv` do M08 e adicione o FastAPI:

```
$ uv init minha-api
$ cd minha-api
$ uv add "fastapi[standard]"
```

E escreva o `main.py`:

```python
from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def raiz():
    return {"mensagem": "Olá, API"}
```

O `@app.get("/")` é um [[decorador]]: ele registra a função logo abaixo como a que responde ao `GET /`. O que a função devolve, o FastAPI transforma em JSON.

Para rodar:

```
$ uv run fastapi dev main.py
```

O comando sobe o [[uvicorn|Uvicorn]], o servidor que fica escutando a porta 8000. Abra `http://localhost:8000` e você vê o JSON. Com o `dev`, ele reinicia sozinho quando você salva o arquivo, como o Vite.

Agora abra `http://localhost:8000/docs`. O FastAPI leu o seu código e montou uma página com todas as rotas, onde dá para testar cada uma com o botão **Try it out**. Essa página segue o padrão [[openapi|OpenAPI]] (antes chamado de Swagger), e é a documentação que o front vai usar para saber o que chamar. Ela se atualiza sozinha: você não escreve documentação à parte.

## Parâmetros

Uma requisição traz dados em três lugares, e o FastAPI decide qual é qual pela assinatura da função.

| Onde vem | Exemplo | Na função |
|---|---|---|
| No caminho | `GET /itens/42` | `{id}` no caminho e `id: int` |
| Na query | `GET /itens?categoria=livro` | parâmetro simples fora do caminho |
| No corpo | `POST /itens` com JSON | parâmetro com tipo de modelo Pydantic |

O [[parametro-de-caminho|parâmetro de caminho]] aparece entre chaves no caminho:

```python
@app.get("/itens/{id}")
def buscar_item(id: int):
    return {"id": id}
```

O type hint `int` do M08 não é enfeite aqui. O FastAPI converte o `"42"` da URL em número, e se alguém pedir `/itens/abc`, ele devolve 422 sozinho, sem chamar a sua função.

O parâmetro que não está no caminho vira [[query-string|query]]. Com valor padrão, é opcional:

```python
@app.get("/itens")
def listar_itens(
    categoria: str | None = None,
    limite: int = 20,
):
    ...
```

Aqui `GET /itens?categoria=livro&limite=5` chama a função com `categoria="livro"` e `limite=5`. Sem a query, valem os padrões.

O [[corpo]] vem de um modelo Pydantic, que é a próxima seção.

## Pydantic

O [[pydantic|Pydantic]] descreve o formato de um dado com uma [[classe]]. Cada campo tem um nome e um type hint:

```python
from pydantic import BaseModel, Field


class ItemCriar(BaseModel):
    nome: str = Field(min_length=1)
    preco: float = Field(gt=0)
    categoria: str | None = None
```

Esse modelo é um [[schema]]: o contrato do que o cliente precisa mandar. Use como tipo de um parâmetro, e o FastAPI lê o corpo da requisição por ele:

```python
@app.post("/itens")
def criar_item(dados: ItemCriar):
    return {"nome": dados.nome}
```

Antes de chamar a sua função, o FastAPI faz a [[validacao|validação]]: confere se cada campo existe, se tem o tipo certo e se cumpre as regras do `Field`. Se algo falhar, ele devolve 422 com a lista do que está errado, e a sua função nem roda:

```json
{
  "detail": [
    {
      "type": "greater_than",
      "loc": ["body", "preco"],
      "msg": "Input should be greater than 0",
      "input": -5
    }
  ]
}
```

O `loc` diz onde está o erro (o campo `preco`, no corpo). É isso que deixa o front mostrar a mensagem do lado do campo certo, como você viu no M07.

Alguns detalhes que pegam muita gente:

- O Pydantic converte quando dá: `"10"` vira `10.0` num campo `float`. Já `"dez"` dá 422.
- Campo que o modelo não tem é ignorado. Se o cliente manda `{"nome": "Caneta", "preco": 2, "id": 99}`, o `id` some.
- Campo sem valor padrão é obrigatório. Com `= None`, vira opcional.

### Entrada e saída

O mesmo dado costuma ter formatos diferentes na entrada e na saída. Para criar um item, o cliente não manda o `id`, porque quem escolhe é o servidor. Na resposta, o `id` aparece. E um usuário tem a `senha_hash` guardada, mas ela nunca pode sair na resposta.

Por isso a Comp separa os modelos:

```python
class ItemCriar(BaseModel):
    nome: str = Field(min_length=1)
    preco: float = Field(gt=0)


class ItemPublico(BaseModel):
    id: int
    nome: str
    preco: float
```

E diz qual sai com o `response_model`:

```python
@app.post("/itens", response_model=ItemPublico)
def criar_item(dados: ItemCriar):
    ...
```

Com o `response_model`, o FastAPI filtra a resposta: mesmo que a função devolva um objeto com mais campos, só saem os do `ItemPublico`. E o `/docs` passa a mostrar o formato exato da resposta.

## Status e erros

Por padrão, toda resposta sai com 200. Para dizer outra coisa, use o `status_code` da rota. Criar algo deve dar 201 Created:

```python
from fastapi import HTTPException, status


@app.post(
    "/itens",
    response_model=ItemPublico,
    status_code=status.HTTP_201_CREATED,
)
def criar_item(dados: ItemCriar):
    ...
```

Para um erro no meio da função, levante uma `HTTPException`, como as exceções do M08:

```python
@app.get("/itens/{id}", response_model=ItemPublico)
def buscar_item(id: int):
    item = itens.get(id)
    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Item não encontrado",
        )
    return item
```

O `raise` para a função na hora, e o cliente recebe `404` com o corpo `{"detail": "Item não encontrado"}`. Todo erro do FastAPI usa esse formato, com a chave `detail`: o front sempre sabe onde procurar a mensagem.

E se o seu código quebrar com uma exceção que ninguém tratou, o FastAPI responde 500 com `Internal Server Error`, sem mostrar a pilha do Python para quem pediu. A pilha aparece só no terminal do servidor.

## Dependências

Muitas rotas precisam da mesma coisa antes de começar: o usuário logado, a conexão com o banco, a configuração. Em vez de cada rota buscar isso, ela declara que precisa, e o FastAPI entrega. Isso é [[injecao-de-dependencia|injeção de dependência]], e no FastAPI se escreve com `Depends`:

```python
from fastapi import Depends, Header


def usuario_atual(
    authorization: str = Header(),
) -> dict:
    # No M10, isto confere o token de verdade.
    if authorization != "Bearer token-de-teste":
        raise HTTPException(status_code=401)
    return {"id": 1, "nome": "Ana"}


@app.get("/eu")
def eu(usuario: dict = Depends(usuario_atual)):
    return usuario
```

Antes de chamar `eu`, o FastAPI chama `usuario_atual`, que lê o [[header]] `Authorization`. Se ela levantar o 401, a rota nem roda. Se der certo, o que ela devolve chega em `usuario`.

Duas vantagens. A regra fica num lugar só: toda rota que precisa de login põe o mesmo `Depends(usuario_atual)`, e se a regra mudar, muda uma função. E a rota fica fácil de testar, porque no teste dá para trocar a dependência por uma que devolve um usuário de mentira, sem login de verdade.

## Middleware

Um [[middleware]] é um código que roda em **toda** requisição, antes e depois da rota. Pense numa portaria: todo mundo passa por ela na entrada e na saída, seja para qual sala for.

```python
import time

from fastapi import Request


@app.middleware("http")
async def medir_tempo(request: Request, call_next):
    inicio = time.perf_counter()
    resposta = await call_next(request)
    ms = (time.perf_counter() - inicio) * 1000
    resposta.headers["X-Tempo"] = f"{ms:.1f}ms"
    return resposta
```

O que vem antes do `call_next` roda na ida, antes da rota. O `call_next(request)` passa a requisição adiante e espera a resposta. O que vem depois roda na volta, e pode mexer na resposta, como aqui, que adiciona um header.

Usos comuns: registrar cada requisição no log, medir o tempo de resposta, dar um [[request-id]] para cada requisição e liberar o front de outro domínio a chamar a API, que é o CORS do M10.

Com mais de um middleware, eles se empilham: o último adicionado é o primeiro a ver a requisição chegando, e o último a ver a resposta saindo.

## Async, só o necessário

O middleware acima usou `async def` e `await`, como o [[async-await|async/await]] do M04. Numa rota, a regra é:

- Use `async def` quando a função espera algo que tem versão assíncrona, chamando com `await`: uma API externa com `httpx.AsyncClient`, um banco com driver assíncrono.
- Use `def` comum no resto. O FastAPI roda essas funções em paralelo sozinho, em outras threads.

O erro a evitar é chamar algo que trava, como `time.sleep(2)` ou `requests.get(...)`, dentro de um `async def`. Enquanto ele espera, a API inteira para de atender os outros. Na dúvida, use `def`.

## Organização

Com três rotas, um `main.py` basta. Com trinta, ninguém acha nada. A Comp organiza assim:

```
app/
  main.py          cria o app e junta os routers
  routers/
    itens.py       as rotas de /itens
  schemas/
    item.py        os modelos Pydantic
  services/
    itens.py       a regra de negócio
```

Cada arquivo de `routers/` tem um `APIRouter`, que é um pedaço do app com as rotas de um assunto:

```python
# app/routers/itens.py
from fastapi import APIRouter

router = APIRouter(prefix="/itens", tags=["itens"])


@router.get("")
def listar_itens():
    ...
```

E o `main.py` junta os pedaços:

```python
# app/main.py
from fastapi import FastAPI

from app.routers import itens

app = FastAPI()
app.include_router(itens.router)
```

A divisão de trabalho é: a rota recebe e responde, e a regra fica no [[service]]. A rota lê os parâmetros, chama o service e transforma o resultado em resposta HTTP (o status, o 404). O service sabe as regras ("só o dono pode apagar o pedido", "o preço não pode ficar negativo") e não sabe nada de HTTP. Assim, a mesma regra serve para uma rota, um script ou um teste, e trocar o banco no M12 muda o service sem mexer nas rotas.

## Exemplo comentado

:::exemplo
A API do catálogo, com os dados em memória. Os modelos:

```python
# app/schemas/item.py
from pydantic import BaseModel, Field


class ItemCriar(BaseModel):
    nome: str = Field(min_length=1, max_length=80)
    preco: float = Field(gt=0)


class ItemPublico(BaseModel):
    id: int
    nome: str
    preco: float
```

O service, que guarda os itens num dicionário. No M12, isto vira um banco, e só este arquivo muda:

```python
# app/services/itens.py
from app.schemas.item import ItemCriar, ItemPublico

_itens: dict[int, ItemPublico] = {}
_proximo_id = 1


def listar() -> list[ItemPublico]:
    return list(_itens.values())


def buscar(id: int) -> ItemPublico | None:
    return _itens.get(id)


def criar(dados: ItemCriar) -> ItemPublico:
    global _proximo_id
    campos = dados.model_dump()
    item = ItemPublico(id=_proximo_id, **campos)
    _itens[item.id] = item
    _proximo_id += 1
    return item


def apagar(id: int) -> bool:
    return _itens.pop(id, None) is not None
```

As rotas, que só traduzem entre HTTP e o service:

```python
# app/routers/itens.py
from fastapi import APIRouter, HTTPException, status

from app.schemas.item import ItemCriar, ItemPublico
from app.services import itens as servico

router = APIRouter(prefix="/itens", tags=["itens"])


@router.get("", response_model=list[ItemPublico])
def listar_itens():
    return servico.listar()


@router.get("/{id}", response_model=ItemPublico)
def buscar_item(id: int):
    item = servico.buscar(id)
    if item is None:
        raise HTTPException(404, "Item não encontrado")
    return item


@router.post(
    "",
    response_model=ItemPublico,
    status_code=status.HTTP_201_CREATED,
)
def criar_item(dados: ItemCriar):
    return servico.criar(dados)


@router.delete(
    "/{id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def apagar_item(id: int):
    if not servico.apagar(id):
        raise HTTPException(404, "Item não encontrado")
```

E o `main.py`, com um middleware que dá um id a cada requisição:

```python
# app/main.py
import uuid

from fastapi import FastAPI, Request

from app.routers import itens

app = FastAPI(title="Catálogo")


@app.middleware("http")
async def request_id(request: Request, call_next):
    rid = request.headers.get("X-Request-ID")
    rid = rid or str(uuid.uuid4())
    resposta = await call_next(request)
    resposta.headers["X-Request-ID"] = rid
    return resposta


app.include_router(itens.router)
```

- O `model_dump()` transforma o modelo num dicionário, e o `**campos` passa cada chave como um argumento, como o `...` do JS.
- O `DELETE` devolve 204 No Content, sem corpo: deu certo, e não há nada para mostrar.
- Se o front já mandou um `X-Request-ID`, a API reaproveita. Assim, o mesmo id aparece no log do front e no do back, e dá para seguir uma requisição de ponta a ponta.

Para testar pelo terminal, com a API rodando:

```
$ curl -X POST localhost:8000/itens \
    -H "Content-Type: application/json" \
    -d '{"nome": "Caneta", "preco": 2.5}'
{"id":1,"nome":"Caneta","preco":2.5}

$ curl -i localhost:8000/itens/99
HTTP/1.1 404 Not Found
x-request-id: 5f0c...
{"detail":"Item não encontrado"}
```

Ou pelo `/docs`, que faz o mesmo com botões.
:::

## Testes

Os desafios D3 a D6 vêm com testes prontos, que usam o `TestClient` do FastAPI. Ele faz requisições para o app sem subir o servidor:

```python
from fastapi.testclient import TestClient

from app.main import app

cliente = TestClient(app)


def test_cria_item():
    r = cliente.post(
        "/itens",
        json={"nome": "Caneta", "preco": 2.5},
    )
    assert r.status_code == 201
    assert r.json()["nome"] == "Caneta"
```

Para rodar, use `uv run pytest`. O pytest acha sozinho as funções que começam com `test_` e mostra quais falharam e por quê. No GitHub, o mesmo comando roda no CI a cada push, e o resultado aparece no PR.

## Cuidado de segurança

:::seguranca
Toda entrada é suspeita. O Pydantic confere o formato (é um número? tem até 80 letras?), mas não a regra de negócio: "esta pessoa pode apagar este item?" é pergunta para o service, e precisa ser feita em toda rota que mexe em dado de alguém.

Nunca devolva o objeto inteiro do banco. Use um modelo de saída com `response_model`, senão campos como `senha_hash` e `is_admin` vazam na resposta sem ninguém perceber.

E nunca receba `dict` como corpo. Sem modelo, o cliente manda o campo que quiser, inclusive os que ele não deveria poder mudar.
:::
