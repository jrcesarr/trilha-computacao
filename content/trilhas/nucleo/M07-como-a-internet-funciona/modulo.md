---
id: nucleo.M07
titulo: Como a internet funciona
trilha: nucleo
ordem: 7
semana: "1º bim · S7"
duracao_min: 120
termos: [cliente, servidor, url, dominio, dns, ip, porta, http, https, requisicao, resposta, metodo-http, header, corpo, status-code, json, api, rest, endpoint, query-string]
---

Ao final deste módulo, você vai conseguir:

1. Descrever o caminho de uma requisição: URL, DNS, conexão, servidor e resposta.
2. Ler uma requisição e uma resposta HTTP (método, URL, headers, corpo, status).
3. Escolher o método e o status certos para cada situação.
4. Explicar o que é uma API e o que torna uma API REST.
5. Explicar o que o HTTPS protege e o que não protege.
6. Fazer requisições com `curl` e com um cliente de API.

## Cliente e servidor

Toda conversa na web tem dois lados. O [[cliente]] pede, e o [[servidor]] responde. O navegador é um cliente. O front que você fez no M06 também: o `fetch('/api/itens')` é ele pedindo. A partir do M09, você vai escrever o outro lado, o servidor em FastAPI.

O pedido se chama [[requisicao|requisição]], e o que volta é a [[resposta]]. Quem começa é sempre o cliente: o servidor não manda nada sem ter recebido um pedido.

## O caminho de uma URL

Uma [[url|URL]] diz onde está o que você quer:

```
https://api.loja.com.br:443/itens?busca=caneta&pagina=2

https             protocolo
api.loja.com.br   domínio
443               porta
/itens            caminho
busca=caneta&...  query string
```

| Parte | O que diz |
|---|---|
| Protocolo | A língua da conversa: `http` ou `https` |
| Domínio | O nome do computador que responde |
| Porta | Qual programa, naquele computador, atende. Se não aparece, é 443 no `https` e 80 no `http` |
| Caminho | Qual recurso você quer |
| Query string | Opções do pedido, depois do `?`, separadas por `&` |

O [[dominio|domínio]] e a [[porta]] dizem com quem falar. O caminho e a [[query-string|query string]] dizem o que pedir.

Computadores na rede não se acham pelo nome, e sim por um número, o [[ip|IP]] (como `104.18.32.7`). O [[dns|DNS]] é a agenda que troca o nome pelo número: o navegador pergunta "qual o IP de `api.loja.com.br`?" e só depois se conecta.

O `localhost` que você usa desde o M05 é o nome do seu próprio computador. Em `localhost:5173`, o 5173 é a porta do Vite. A API do M09 vai rodar em outra porta, a 8000, na mesma máquina.

## HTTP por dentro

O [[http|HTTP]] é texto. Abra o DevTools (F12), vá na aba **Network**, recarregue uma página e clique numa linha. Uma requisição é assim:

```http
GET /itens?busca=caneta HTTP/1.1
Host: api.loja.com.br
Accept: application/json
Authorization: Bearer eyJhbGciOi...
```

E a resposta:

```http
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 58

[{"id": 1, "nome": "Caneta azul", "preco": 2.5}]
```

A primeira linha da requisição tem o **método**, o caminho e a versão. A da resposta tem o **status**. Depois vêm os [[header|headers]], um por linha, e, depois de uma linha em branco, o [[corpo]].

Os headers que mais aparecem no dia a dia:

| Header | Para quê |
|---|---|
| `Content-Type` | O formato do corpo. Para API, quase sempre `application/json` |
| `Authorization` | Quem está pedindo, normalmente com um token (M10) |
| `Cookie` | Os dados que o navegador guardou para aquele site |
| `Origin` | De qual site veio o pedido. É o que o CORS confere (M10) |

## Métodos

O [[metodo-http|método]] diz o que o cliente quer fazer:

| Método | Ação | Exemplo |
|---|---|---|
| `GET` | Ler | `GET /itens` |
| `POST` | Criar | `POST /itens` |
| `PUT` | Trocar inteiro | `PUT /itens/42` |
| `PATCH` | Alterar uma parte | `PATCH /itens/42` |
| `DELETE` | Apagar | `DELETE /itens/42` |

A regra que mais importa: `GET` não muda nada no servidor. O navegador repete um `GET` quando você recarrega, o buscador segue links com `GET`, a página guarda em cache. Se um `GET` apaga algo, alguma dessas coisas vai apagar sem querer.

## Status codes

O [[status-code|status code]] é o número que resume a resposta. O primeiro dígito diz a família:

| Família | Quer dizer |
|---|---|
| 2xx | Deu certo |
| 3xx | Vá buscar em outro lugar (redirecionamento) |
| 4xx | O erro é do cliente: o pedido veio errado |
| 5xx | O erro é do servidor: o pedido estava certo, mas ele falhou |

Os que você vai ver toda semana:

| Status | Quando |
|---|---|
| 200 OK | Deu certo, e o corpo tem o resultado |
| 201 Created | Criou, como num `POST` |
| 204 No Content | Deu certo, e não há corpo (um `DELETE`) |
| 400 Bad Request | O pedido veio malformado |
| 401 Unauthorized | Não sei quem você é: falta login ou o token venceu |
| 403 Forbidden | Sei quem você é, mas você não pode |
| 404 Not Found | Isso não existe |
| 409 Conflict | Choca com o estado atual (e-mail já cadastrado) |
| 422 Unprocessable Content | O formato está certo, mas os dados não valem (o FastAPI usa muito) |
| 500 Internal Server Error | Bug no servidor |

401 e 403 são os que mais confundem. Pense numa festa: 401 é o segurança dizendo "não sei quem é você, mostre o convite". 403 é "vi o seu convite, mas ele não dá acesso à área VIP".

## JSON

O [[json|JSON]] é o formato que front e back trocam. Parece um objeto do JavaScript, mas é **texto**, com regras mais rígidas: as chaves vão entre aspas duplas, e não há funções nem `undefined`.

```ts
const item = { id: 1, nome: 'Caneta' } // objeto

// Para enviar: objeto vira texto.
const texto = JSON.stringify(item)
// '{"id":1,"nome":"Caneta"}'

// Ao receber: texto vira objeto.
const devolta = JSON.parse(texto)
```

O `r.json()` do `fetch` é um `JSON.parse` do corpo da resposta. E o `body: JSON.stringify(novo)` do M06 é o caminho contrário.

## API e REST

Uma [[api|API]] é o cardápio de operações que um sistema oferece para outros programas. Cada item do cardápio é um [[endpoint]]: um método mais um caminho, como `GET /itens`.

[[rest|REST]] é um jeito de organizar esse cardápio que quase toda API da Comp segue:

- O caminho diz **o quê**: um recurso, com nome no plural. `/itens` é a coleção, `/itens/42` é um item.
- O método diz **o que fazer** com ele.
- O status diz **o resultado**.

```
GET    /pedidos        lista os pedidos
POST   /pedidos        cria um pedido
GET    /pedidos/42     mostra o pedido 42
PATCH  /pedidos/42     altera o pedido 42
DELETE /pedidos/42     apaga o pedido 42
```

O que não é REST: verbos no caminho, como `POST /criarPedido` ou `GET /apagarPedido?id=42`. O verbo já está no método.

## HTTPS

O [[https|HTTPS]] é o HTTP dentro de uma conexão criptografada. O cadeado no navegador garante duas coisas:

1. Ninguém no meio do caminho (o Wi-Fi, o provedor) consegue ler ou alterar o que vai e volta.
2. O servidor é mesmo o dono daquele domínio.

O que ele **não** garante: que o site é confiável. Um site de golpe também tem cadeado. E não garante que o back valida os dados: isso é com quem escreveu o back.

## Exemplo comentado: a mesma busca de três jeitos

**1. Na aba Network.** No catálogo do M06, abra o DevTools, aba Network, e recarregue. Clique na linha `itens`. Em **Headers**, aparecem o método, a URL, o status e os headers. Em **Response**, o JSON que voltou.

**2. Com `curl` no Git Bash.** O `-i` mostra os headers da resposta, além do corpo:

```bash
curl -i "https://api.loja.com.br/itens?busca=caneta"
```

```http
HTTP/2 200
content-type: application/json
cache-control: no-store

[{"id":1,"nome":"Caneta azul","preco":2.5}]
```

Para criar um item, `-X` escolhe o método, `-H` põe um header e `-d` manda o corpo:

```bash
curl -i -X POST https://api.loja.com.br/itens \
  -H "Content-Type: application/json" \
  -d '{"nome": "Caderno", "preco": 12}'
```

A resposta esperada é `201 Created`, com o item novo no corpo.

**3. No Bruno** (ou no Postman). É o `curl` com tela: você escolhe o método, cola a URL, preenche headers e corpo em abas, e guarda as requisições numa coleção. Na Comp, a coleção do projeto fica no repositório, para todo mundo testar a API do mesmo jeito.

## Cuidado de segurança

:::seguranca
Tudo o que vai na URL, inclusive a query string, fica gravado em logs de servidor, no histórico do navegador e aparece em prints. Senha e token nunca vão na URL: vão no corpo de um `POST` ou num header.

E HTTP sem S numa rede pública, como a do alojamento, pode ser lido por qualquer um na mesma rede. Login, só com HTTPS.
:::
