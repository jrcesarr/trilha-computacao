---
id: nucleo.M10
titulo: CORS e autenticação
trilha: nucleo
ordem: 10
semana: "1º bim · S7"
duracao_min: 180
termos: [origem, politica-de-mesma-origem, cors, preflight, autenticacao, autorizacao, token, jwt, assinatura, expiracao, bearer, sessao, papel, controle-de-acesso]
---

Ao final deste módulo, você vai conseguir:

1. Explicar por que o navegador bloqueia chamadas entre origens diferentes e o que o CORS libera.
2. Configurar o CORS no FastAPI só para as origens certas.
3. Explicar a diferença entre autenticação e autorização.
4. Explicar o que é um JWT, o que ele carrega e por que não é criptografado.
5. Fazer o fluxo de login: o front entra pelo Supabase, manda o token, e o back confere.
6. Proteger uma rota e conferir se o usuário pode mexer naquele recurso.

## Origem

Junte o front do M06 com a API do M09: o Vite em `localhost:5173` faz um `fetch('http://localhost:8000/itens')`. A API responde 200, o Network do DevTools mostra a resposta, e mesmo assim o seu código recebe um erro, com esta mensagem no Console:

```
Access to fetch at 'http://localhost:8000/itens'
from origin 'http://localhost:5173' has been
blocked by CORS policy: No 'Access-Control-Allow-
Origin' header is present on the requested resource.
```

Para entender, comece pela [[origem]]: é o protocolo, o domínio e a porta de uma URL, juntos. Se um dos três muda, a origem é outra.

| URL | Origem |
|---|---|
| `http://localhost:5173/itens` | `http://localhost:5173` |
| `http://localhost:8000/itens` | `http://localhost:8000` |
| `https://comp.dev/sobre` | `https://comp.dev` |
| `https://api.comp.dev/itens` | `https://api.comp.dev` |

O caminho não conta: `/itens` e `/sobre` no mesmo site são a mesma origem. Já a porta conta, então o Vite e o FastAPI, na mesma máquina, são origens diferentes. E `api.comp.dev` é outra origem que `comp.dev`, porque o domínio é outro.

## Por que o navegador bloqueia

O navegador segue a [[politica-de-mesma-origem|política de mesma origem]]: o código de uma página pode **mandar** requisições para qualquer lugar, mas só pode **ler** a resposta se ela vier da mesma origem da página.

Pense no que aconteceria sem essa regra. Você está logado no banco numa aba. Em outra aba, abre um site qualquer, que tem um `fetch('https://seubanco.com/extrato')`. O navegador manda a requisição com os seus cookies do banco, e o banco responde com o seu extrato. Sem a política, o site qualquer leria o extrato e mandaria para quem quisesse.

Com a política, o navegador entrega a resposta para a página só se ela for do banco. O site qualquer recebe um erro.

## O que o CORS faz

Às vezes, a outra origem é sua, como o front em `comp.dev` chamando a API em `api.comp.dev`. Para isso existe o [[cors|CORS]] (Cross-Origin Resource Sharing): a API diz, num header da resposta, quais origens podem ler.

```
Access-Control-Allow-Origin: http://localhost:5173
```

Quando o navegador vê esse header com a origem da página, ele entrega a resposta para o seu código. Sem ele, bloqueia.

Para requisições que podem mudar algo no servidor, como um `DELETE`, ou que levam headers como o `Authorization`, o navegador pergunta antes. Ele manda um [[preflight]], uma requisição `OPTIONS` que diz "a página de `localhost:5173` quer fazer um `DELETE` com o header `Authorization`, pode?". Só se a API responder que pode, a requisição de verdade sai.

:::atencao
O CORS é uma regra **do navegador**. O `curl`, o Bruno, um script Python e outro servidor ignoram o CORS e leem qualquer resposta. Por isso, CORS não protege a sua API de ninguém: ele protege quem usa um navegador de um site malicioso lendo dados em nome dele. Quem protege a API é a autenticação, a partir da próxima seção.
:::

## CORS no FastAPI

O FastAPI tem um middleware pronto, o `CORSMiddleware`. Ele responde o preflight e adiciona os headers em toda resposta:

```python
from fastapi.middleware.cors import CORSMiddleware

ORIGENS = [
    "http://localhost:5173",
    "https://catalogo.comp.dev",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENS,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
```

Liste as origens reais: a do Vite, para desenvolver, e a do front publicado. No projeto, a lista costuma vir de uma variável de ambiente, porque muda entre a sua máquina e a produção.

O atalho `allow_origins=["*"]` libera qualquer site. Com `allow_credentials=True` junto, que permite mandar os cookies, ele é um erro grave. A especificação do CORS proíbe `*` com credenciais, mas o FastAPI contorna isso devolvendo a origem de quem pediu, seja ela qual for. Resultado: qualquer site aberto no navegador do usuário chama a sua API como se fosse ele, e lê a resposta.

Quando aparecer erro de CORS, leia a mensagem no Console. Ela diz qual origem tentou, qual header faltou e se o problema foi no preflight. Confira se a origem está na lista exatamente igual: `http://localhost:5173` não é `http://127.0.0.1:5173`, nem `http://localhost:5173/` com a barra no fim.

## Autenticação e autorização

Liberado o CORS, falta saber quem está chamando, e o que essa pessoa pode fazer. São duas perguntas diferentes:

- [[autenticacao|Autenticação]]: quem é você? É o login. Se falhar (não mandou o token, ou ele não vale), a resposta é **401**.
- [[autorizacao|Autorização]]: você pode fazer isto? Se a pessoa é conhecida, mas não tem permissão, a resposta é **403**.

A Ana está logada, então passou pela autenticação. Ela pede `DELETE /pedidos/42`, mas o pedido 42 é da Bia. Estar logada não deixa a Ana apagar o pedido de outra pessoa: isso é autorização, e o certo é 403 (ou 404, para não contar que o pedido existe, como você viu no M07).

## Token e JWT

Fazer login a cada requisição seria lento, e mandar a senha toda hora seria perigoso. Então o login acontece uma vez, e o servidor de autenticação devolve um [[token]]: um texto que prova que você já entrou. Daí em diante, cada requisição leva o token, e não a senha.

O formato mais comum é o [[jwt|JWT]] (JSON Web Token), que o Supabase usa. Ele parece um texto aleatório, mas tem três partes separadas por pontos:

```
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbmEifQ.c2lnbmF0
cabeçalho           .dados             .assinatura
```

- O **cabeçalho** diz o algoritmo da assinatura.
- Os **dados** (o payload) dizem quem é a pessoa: o `sub` é o id do usuário, e vêm também o `email`, o `exp` e outros campos.
- A [[assinatura]] é calculada a partir das outras duas partes com uma chave que só o servidor de autenticação tem.

As duas primeiras partes são JSON em base64, que é só outra forma de escrever, e não criptografia. Qualquer um lê:

```python
import jwt

dados = jwt.decode(
    token,
    options={"verify_signature": False},
)
print(dados)
# {'sub': 'ana', 'email': 'ana@comp.dev',
#  'exp': 1767236400, ...}
```

Então o JWT não guarda segredo. Nunca ponha nele nada que a pessoa não possa ver.

O que a assinatura garante é que ninguém **altere** o token. Se a Ana trocar o `sub` dela pelo da Bia, a assinatura não bate mais, e o servidor recusa. Para assinar um token novo, ela precisaria da chave, que fica só no servidor.

E todo token tem prazo: o `exp` é a [[expiracao|expiração]], um número de segundos desde 1970 (o "timestamp Unix"). Depois dela, o token não vale, e o front pede outro ao Supabase sem a pessoa perceber. O prazo curto limita o estrago se um token vazar.

## O fluxo da Comp

Juntando tudo, o login num projeto da Comp funciona assim:

```
Front          Supabase Auth          API
  |                  |                  |
  |-- e-mail, senha->|                  |
  |<------ JWT ------|                  |
  |                                     |
  |-- GET /pedidos -------------------->|
  |   Authorization: Bearer <JWT>       |
  |                                     |
  |               confere a assinatura  |
  |               e o exp, acha o dono  |
  |<-------- 200, os pedidos dela ------|
```

No front, o Supabase cuida do login e guarda a [[sessao|sessão]]. Antes de cada chamada, pegue o token da sessão e mande no header `Authorization`, no formato [[bearer|Bearer]]:

```ts
const { data } = await supabase.auth.getSession()
const token = data.session?.access_token

const resposta = await fetch(`${URL_API}/pedidos`, {
  headers: token
    ? { Authorization: `Bearer ${token}` }
    : {},
})
```

No back, uma dependência (o `Depends` do M09) lê o header, confere o token e devolve o usuário. Projetos novos do Supabase assinam com uma chave privada e publicam a chave pública num endereço, o JWKS. A API baixa a chave pública e confere a assinatura com ela:

```python
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

JWKS = f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
chaves = jwt.PyJWKClient(JWKS)
bearer = HTTPBearer(auto_error=False)


def usuario_atual(
    cred: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer),
    ],
) -> Usuario:
    if cred is None:
        raise HTTPException(401, "Faça login")
    try:
        token = cred.credentials
        chave = chaves.get_signing_key_from_jwt(token)
        dados = jwt.decode(
            token,
            chave,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
        )
    except jwt.PyJWTError:
        raise HTTPException(401, "Sessão inválida")
    return Usuario(id=dados["sub"])
```

O `jwt.decode` confere a assinatura, o `exp` e o `aud` (para quem o token foi emitido). Qualquer falha vira 401. Repare no `algorithms`: a API diz quais algoritmos aceita, e não confia no que o cabeçalho do token diz.

Uma rota que precisa de login só declara a dependência:

```python
@router.get("/pedidos")
def meus_pedidos(
    usuario: Annotated[Usuario, Depends(usuario_atual)],
):
    return servico.pedidos_de(usuario.id)
```

O front nunca decide permissão sozinho. Ele pode esconder o que a pessoa não usa, mas quem diz o que ela pode é a API.

## Autorização no back

A autenticação diz quem é. A autorização é uma regra de negócio, então fica no service (M09), e precisa ser feita em toda rota que mexe em dado de alguém:

```python
class SemPermissao(Exception):
    pass


def apagar_pedido(id: int, usuario: Usuario) -> None:
    pedido = buscar(id)
    if pedido is None:
        raise NaoEncontrado()
    if pedido.usuario_id != usuario.id:
        raise SemPermissao()
    _pedidos.pop(id)
```

E a rota traduz as exceções em status:

```python
try:
    servico.apagar_pedido(id, usuario)
except servico.NaoEncontrado:
    raise HTTPException(404, "Pedido não encontrado")
except servico.SemPermissao:
    raise HTTPException(403, "Sem permissão")
```

Muitos sistemas também têm um [[papel]] por usuário, como `admin` e `membro`, guardado no banco. A regra fica: o dono apaga o próprio pedido, e o admin apaga qualquer um. Todas essas regras juntas são o [[controle-de-acesso|controle de acesso]] do sistema.

Esconder o botão "Apagar" no front para quem não é admin é bom para a experiência: ninguém clica num botão que vai dar erro. Mas não protege nada. Qualquer um abre o Console, ou usa o `curl` com o próprio token, e chama o `DELETE` direto. A regra que vale é a do back.

## Exemplo comentado

:::exemplo
O catálogo do M09 ganha login: só quem está logado cria item, e só o dono apaga.

Primeiro, o erro de CORS. Com o front em `localhost:5173` chamando a API sem configurar nada, o Console mostra o erro do começo do módulo. No `main.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
```

Agora a resposta traz `Access-Control-Allow-Origin: http://localhost:5173`, e o front lê os itens.

O item ganha um dono, que vem do token, e não do corpo:

```python
@router.post(
    "",
    response_model=ItemPublico,
    status_code=201,
)
def criar_item(
    dados: ItemCriar,
    usuario: Annotated[Usuario, Depends(usuario_atual)],
):
    return servico.criar(dados, dono_id=usuario.id)
```

Se o `dono_id` viesse no `ItemCriar`, qualquer um criaria itens em nome de outra pessoa. O id do usuário só pode vir do token, que a API conferiu.

E o `DELETE` confere o dono:

```python
@router.delete("/{id}", status_code=204)
def apagar_item(
    id: int,
    usuario: Annotated[Usuario, Depends(usuario_atual)],
):
    item = servico.buscar(id)
    if item is None:
        raise HTTPException(404, "Item não encontrado")
    if item.dono_id != usuario.id:
        raise HTTPException(403, "Só o dono apaga")
    servico.apagar(id)
```

Testando com dois tokens, o da Ana (que criou o item 1) e o da Bia:

```
$ curl -X DELETE localhost:8000/itens/1
{"detail":"Faça login"}                     401

$ curl -X DELETE localhost:8000/itens/1 \
    -H "Authorization: Bearer $TOKEN_BIA"
{"detail":"Só o dono apaga"}                403

$ curl -X DELETE localhost:8000/itens/1 \
    -H "Authorization: Bearer $TOKEN_ANA"
                                            204
```

No front, o botão "Apagar" aparece só nos itens em que `item.dono_id` é o id do usuário logado. Isso deixa a tela mais limpa, e a regra continua no back.
:::

## Cuidado de segurança

:::seguranca
O token é a chave de casa: quem tem, entra como você até ele expirar. Ele não vai para log, `print`, URL nem mensagem de erro. E não cole token de verdade em site que decodifica JWT: decodifique na sua máquina, com o código acima.

O JWT não guarda segredo, porque qualquer um lê os dados. A chave que assina tokens fica só no servidor, no `.env`, e nunca vai para o Git nem para o front. No Supabase, a chave `service_role` (ou `sb_secret`) passa por cima de todas as regras do banco: ela também nunca sai do servidor.

E "o front esconde o botão" nunca é controle de acesso. Toda rota que mexe em dado de alguém confere, no back, se quem chamou pode.
:::
