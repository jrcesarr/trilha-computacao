---
id: nucleo.M04
titulo: JavaScript no navegador
trilha: nucleo
ordem: 4
semana: "1º bim · S5"
duracao_min: 180
termos: [variavel, tipo, funcao, arrow-function, array, objeto, desestruturacao, dom, evento, promise, async-await, fetch, json, xss, console]
---

Ao final deste módulo, você vai conseguir:

1. Usar variáveis, tipos, condicionais, laços e funções em JavaScript.
2. Trabalhar com arrays e objetos usando `map`, `filter`, `find` e desestruturação.
3. Selecionar e alterar elementos da página e reagir a cliques.
4. Buscar dados de uma API com `fetch`, `async` e `await`.
5. Ler um erro no Console e achar a linha que o causou.
6. Explicar por que manter a tela igual aos dados, à mão, fica difícil. É o problema que o React resolve.

## Onde o JavaScript roda

O JavaScript roda no navegador, junto com a página. Ele entra no HTML por uma tag `<script>`, normalmente no fim do `<body>` ou com `defer`, para a página já existir quando ele rodar:

```html
<script src="app.js" defer></script>
```

O primeiro lugar para testar é o [[console|Console]] do DevTools (F12, aba Console). Tudo o que você digita ali roda na hora, na página aberta:

```js
console.log('Olá')   // escreve no Console
2 + 2                // o Console mostra o resultado: 4
```

## O básico da linguagem

Uma [[variavel|variável]] guarda um valor com um nome:

```js
const nome = 'Ana'   // não muda depois
let pontos = 0       // pode mudar
pontos = pontos + 10
```

Use `const` sempre que der, e `let` quando o valor precisar mudar. O `var` é o jeito antigo: ele ignora as chaves `{ }` e causa bugs difíceis de achar, então a Comp não usa.

Todo valor tem um [[tipo]]:

| Tipo | Exemplo |
|---|---|
| string (texto) | `'Ana'`, `"oi"` |
| number | `42`, `3.14` |
| boolean | `true`, `false` |
| null | `null`: "vazio de propósito" |
| undefined | `undefined`: "ainda não tem valor" |
| object | `{ nome: 'Ana' }`, `[1, 2, 3]` |

Para comparar, use sempre `===`. O `==` converte os tipos antes e dá resultados estranhos: `1 == '1'` é `true`, `0 == ''` também. Com `===`, número e texto nunca são iguais.

Template strings, com crase, juntam texto e valores:

```js
const msg = `Olá, ${nome}! Você tem ${pontos} pontos.`
```

Condicionais e laços:

```js
if (pontos >= 100) {
  console.log('Subiu de nível')
} else if (pontos > 0) {
  console.log('Quase lá')
} else {
  console.log('Comece pelo D1')
}

for (const fruta of ['maçã', 'banana']) {
  console.log(fruta)
}
```

## Funções

Uma [[funcao|função]] é um trecho de código com nome, que recebe valores (parâmetros) e devolve um resultado com `return`:

```js
function dobro(n) {
  return n * 2
}

dobro(21)  // 42
```

A [[arrow-function|arrow function]] é um jeito mais curto de escrever a mesma coisa. Com uma expressão só, o `return` fica implícito:

```js
const dobro = (n) => n * 2
```

Em JavaScript, função é um valor como outro qualquer: dá para guardar numa variável e passar para outra função. É isso que `map`, `filter` e `addEventListener` fazem: você entrega uma função, e eles chamam na hora certa.

```js
const numeros = [1, 2, 3]
// map chama dobro para cada número: [2, 4, 6]
numeros.map(dobro)
```

## Arrays e objetos

Um [[array]] é uma lista. Um [[objeto]] agrupa valores com nomes:

```js
const livro = {
  titulo: 'Cálculo',
  preco: 60,
  categoria: 'Matemática',
}
livro.titulo  // 'Cálculo'

const livros = [
  livro,
  { titulo: 'Física', preco: 45, categoria: 'Física'},
]
livros[0].preco  // 60
livros.length    // 2
```

Os métodos de array que você mais vai usar, e o que cada um devolve:

| Método | Devolve |
|---|---|
| `map` | Array novo, do mesmo tamanho, com cada item transformado |
| `filter` | Array novo só com os itens que passam no teste |
| `find` | O primeiro item que passa no teste, ou `undefined` |
| `some` | `true` se algum item passa |
| `reduce` | Um valor só, acumulado item a item |
| `push` | O novo tamanho. Altera o próprio array |

```js
// ['Cálculo', 'Física']
livros.map((l) => l.titulo)
// [o livro de Física]
livros.filter((l) => l.preco < 50)
// o livro de Cálculo
livros.find((l) => l.preco > 50)
// false
livros.some((l) => l.preco > 100)
// 105, a soma dos preços
livros.reduce((t, l) => t + l.preco, 0)
// 3, e o próprio livros agora tem 3 itens
livros.push({ titulo: 'Química', preco: 40 })
```

`map` e `filter` **não alteram** o array original: eles devolvem um novo. Isso é bom, porque outra parte do código que usa o array original não leva susto. O `push` é o contrário: muda o array no lugar.

A [[desestruturacao|desestruturação]] tira valores de um objeto ou array direto para variáveis, e o spread (`...`) copia:

```js
// titulo = 'Cálculo' e preco = 60
const { titulo, preco } = livro
// o primeiro livro
const [primeiro] = livros

// cópia do livro, com o preço trocado
const maisCaro = { ...livro, preco: 80 }
// cópia da lista, com um item a mais
const todos = [...livros, maisCaro]
```

## DOM e eventos

O [[dom|DOM]] é a árvore de elementos da página, que o JavaScript consegue ler e alterar:

| Para | Use |
|---|---|
| Achar um elemento | `document.querySelector('#lista')` (o mesmo seletor do CSS) |
| Trocar o texto | `el.textContent = 'Novo texto'` |
| Ligar e desligar uma classe | `el.classList.toggle('feita')` |
| Criar um elemento | `document.createElement('li')` |
| Colocar dentro de outro | `lista.append(li)` |
| Reagir a um clique | `botao.addEventListener('click', funcao)` |

Um [[evento]] é algo que acontece na página: um clique, uma tecla, o envio de um formulário. Com `addEventListener`, você diz qual função roda quando ele acontecer.

Toda tela interativa segue o mesmo ciclo:

1. Acontece um **evento** (clique no botão).
2. O código **muda o dado** (acrescenta um item no array).
3. O código **atualiza a tela** para ficar igual ao dado.

```js
const contador = document.querySelector('#contador')
const botao = document.querySelector('#mais')
let cliques = 0

botao.addEventListener('click', () => {
  // muda o dado
  cliques += 1
  // atualiza a tela
  contador.textContent = String(cliques)
})
```

## Assíncrono e fetch

Buscar dados na rede demora: às vezes milissegundos, às vezes segundos. Se o JavaScript parasse esperando, a página inteira travaria: botões e campos parariam de responder. Por isso, o que demora devolve uma [[promise|Promise]], uma promessa de que o valor vai chegar, e o código segue.

Com [[async-await|async e await]], você escreve como se fosse em sequência, e o navegador continua livre enquanto espera:

```js
async function carregarLivros() {
  try {
    const resposta = await fetch('/api/livros')
    if (!resposta.ok) {
      throw new Error(`A API respondeu ${resposta.status}`)
    }
    const livros = await resposta.json()
    mostrarLivros(livros)
  } catch (erro) {
    mostrarErro(erro.message)
  }
}
```

Linha a linha:

- O [[fetch]] faz o pedido. O `await` espera a resposta chegar.
- `resposta.ok` é falso quando a API responde com erro (404, 500). O `fetch` **não** dá erro nesses casos, então você precisa conferir.
- `resposta.json()` lê o corpo da resposta, que vem em [[json|JSON]], e transforma em objetos. Também demora, então também leva `await`.
- O `try`/`catch` pega qualquer erro do caminho: rede fora do ar, resposta ruim ou JSON quebrado.

`await` só funciona dentro de uma função `async`.

## Ler erros

Quando algo dá errado, o Console mostra a mensagem em vermelho, o arquivo e a linha:

```
Uncaught TypeError: Cannot read properties of
  undefined (reading 'titulo')
    at mostrarLivro (app.js:12:24)
    at app.js:30:1
```

Leia de cima para baixo:

1. **O tipo e a mensagem.** "Cannot read properties of undefined (reading 'titulo')": você tentou ler `.titulo` de algo que é `undefined`.
2. **Onde.** `app.js:12`: linha 12, dentro da função `mostrarLivro`. As linhas de baixo mostram quem chamou quem.
3. **A pergunta certa.** Por que aquilo era `undefined`? Quase sempre: o `find` não achou nada, faltou um `await`, ou o nome do campo está diferente do que a API manda.

Para investigar, `console.log(livro)` logo antes da linha mostra o valor. Para ir mais fundo, clique no número da linha na aba Sources do DevTools: é um breakpoint, e o código para ali, com todas as variáveis à vista.

## Exemplo comentado: lista de tarefas em JS puro

Uma lista com três funções: adicionar, marcar como feita e filtrar. Repare em quanto código existe só para a tela acompanhar o array.

```html
<form id="nova">
  <input id="titulo" />
  <button>Adicionar</button>
</form>
<p>Pendentes: <span id="pendentes">0</span></p>
<select id="filtro">
  <option value="todas">Todas</option>
  <option value="pendente">Pendentes</option>
</select>
<ul id="lista"></ul>
```

```js
// O dado: a fonte da verdade.
let tarefas = []
let filtro = 'todas'

const lista = document.querySelector('#lista')
const pendentes = document.querySelector('#pendentes')

// Desenha a tela inteira a partir do dado.
function desenhar() {
  lista.replaceChildren()  // apaga o que tinha
  const visiveis = filtro === 'todas'
    ? tarefas
    : tarefas.filter((t) => t.status === filtro)

  for (const tarefa of visiveis) {
    const li = document.createElement('li')
    li.textContent = tarefa.titulo
    const feita = tarefa.status === 'feita'
    li.classList.toggle('feita', feita)
    li.addEventListener('click', () => {
      tarefa.status = feita ? 'pendente' : 'feita'
      desenhar()  // mudou o dado: redesenha
    })
    lista.append(li)
  }

  // E o contador, que depende do mesmo dado.
  const n = tarefas.filter((t) => t.status === 'pendente')
  pendentes.textContent = String(n.length)
}

const form = document.querySelector('#nova')
form.addEventListener('submit', (ev) => {
  // sem isso, o formulário recarrega a página
  ev.preventDefault()
  const campo = document.querySelector('#titulo')
  const titulo = campo.value.trim()
  if (!titulo) return
  tarefas = [...tarefas, { titulo, status: 'pendente' }]
  campo.value = ''
  desenhar()
})

const select = document.querySelector('#filtro')
select.addEventListener('change', (ev) => {
  filtro = ev.target.value
  desenhar()
})
```

Funciona, mas repare:

- Toda mudança no dado precisa terminar em `desenhar()`. Esqueceu uma vez, e a tela mostra uma coisa e o array guarda outra.
- O contador de pendentes depende do mesmo dado que a lista. Se outra parte da tela também depender (um título "3 tarefas", um badge no menu), cada uma é mais um lugar para lembrar.
- Redesenhar a lista inteira a cada clique é simples, mas joga fora o que estava na tela, inclusive o foco de quem usa teclado.

Guarde essa sensação. No M05, o React faz o "atualizar a tela" sozinho: você muda o dado, e ele cuida do resto.

## Cuidado de segurança

:::seguranca
`innerHTML` com texto que veio do usuário ou de uma API deixa qualquer um injetar código na sua página. Isso é [[xss|XSS]]. Um comentário como `<img src=x onerror="...">` vira código rodando no navegador de todo mundo que abrir a página. Para mostrar texto, use `textContent`, que mostra o `<` como texto, sem virar tag.
:::

E nada que está no JavaScript do navegador é secreto. Qualquer pessoa abre o DevTools e lê o código inteiro, inclusive constantes e chaves. Chave de API fica no back.
