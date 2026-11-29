---
id: nucleo.M05
titulo: React e TypeScript
trilha: nucleo
ordem: 5
semana: "1º bim · S6"
duracao_min: 180
termos: [react, componente, jsx, props, estado, renderizacao, evento, key, vite, package-json, node-modules, typescript, tipo, union, inferencia]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o que o React resolve em relação ao JavaScript puro do Entregável 1.
2. Criar um projeto com Vite e saber para que serve cada arquivo.
3. Escrever componentes com JSX, passar props e juntar componentes.
4. Usar estado e eventos, e explicar por que a tela atualiza sozinha.
5. Mostrar listas com `key` e esconder ou mostrar partes da tela.
6. Tipar props e estado com o básico de TypeScript.

## O problema

No Entregável 1, cada mudança nos dados exigia lembrar de atualizar a tela: a lista, o contador de favoritos, o filtro. Esqueceu um, e a tela mentia.

O [[react|React]] inverte isso. Você não diz **como** mudar a tela. Você descreve **como a tela fica** a partir dos dados, e o React descobre o que mudou e atualiza só isso:

```tsx
// Em vez de "crie um li, ponha o texto,
// coloque na lista", você diz: a lista
// é isto, a partir das tarefas.
<ul>
  {tarefas.map((t) => <li key={t.id}>{t.titulo}</li>)}
</ul>
```

Mudou o array de tarefas, a lista acompanha. Não existe mais "esqueci de chamar o `desenhar()`".

## Criando o projeto

O [[vite|Vite]] cria e roda projetos React:

```bash
npm create vite@latest catalogo -- --template react-ts
cd catalogo
npm install      # baixa as dependências
npm run dev      # sobe em http://localhost:5173
```

| Arquivo | Para quê |
|---|---|
| `index.html` | A página que o navegador abre. Tem uma `<div id="root">`, onde o React desenha |
| `src/main.tsx` | O ponto de entrada: liga o React à `div#root` e renderiza o `App` |
| `src/App.tsx` | O componente principal. É por ele que você começa |
| [[package-json]] | O nome do projeto, os scripts (`dev`, `build`) e as dependências |
| [[node-modules]] | O código das dependências, baixado pelo `npm install`. Fica fora do Git |
| `vite.config.ts` | A configuração do Vite |

Com o `npm run dev` rodando, salvar um arquivo já atualiza o navegador.

## Componentes e JSX

Um [[componente]] é uma função que devolve o pedaço de tela que ela cuida. O nome começa com letra maiúscula:

```tsx
function Saudacao() {
  const nome = 'Ana'
  return <h1 className="text-2xl">Olá, {nome}!</h1>
}
```

Aquilo que parece HTML é [[jsx|JSX]]: um jeito de escrever a tela dentro do JavaScript. As diferenças que mais pegam:

- `class` vira `className` (porque `class` é palavra reservada do JavaScript).
- `{ }` coloca qualquer expressão JavaScript dentro do JSX: `{nome}`, `{preco * 2}`, `{lista.length}`.
- Toda tag fecha, inclusive `<img />` e `<input />`.
- Um componente devolve um elemento só. Para devolver dois, embrulhe em `<>...</>`.

Um componente usa outros como se fossem tags:

```tsx
function App() {
  return (
    <main>
      <Saudacao />
      <Saudacao />
    </main>
  )
}
```

Na Comp, um componente por arquivo, com o mesmo nome: `Saudacao.tsx`.

## Props

[[props|Props]] são os dados que o componente pai passa para o filho, como atributos:

```tsx
function Saudacao({ nome }: { nome: string }) {
  return <h1>Olá, {nome}!</h1>
}

<Saudacao nome="Ana" />
<Saudacao nome="Bia" />
```

Props são só leitura: o filho nunca muda as props que recebeu. Se precisa mudar, quem é dono do dado (o pai) passa também uma função para isso.

`children` é a prop especial com o que vai entre as tags:

```tsx
type PropsCaixa = { children: React.ReactNode }

function Caixa({ children }: PropsCaixa) {
  return <div className="p-4 shadow">{children}</div>
}

<Caixa><p>Qualquer coisa aqui dentro</p></Caixa>
```

## Estado e eventos

[[estado|Estado]] é um dado que muda enquanto a tela está aberta, e que aparece na tela. Ele é criado com `useState`, que devolve o valor atual e a função que troca o valor:

```tsx
import { useState } from 'react'

function Contador() {
  const [cliques, setCliques] = useState(0)
  return (
    <button onClick={() => setCliques(cliques + 1)}>
      Cliquei {cliques} vezes
    </button>
  )
}
```

O ciclo do M04 continua, mas a última parte some:

1. Acontece um [[evento]]: `onClick`.
2. O código muda o dado: `setCliques(cliques + 1)`.
3. ~~Atualizar a tela.~~ O React chama `Contador()` de novo, compara o resultado com a tela e muda só o que for diferente. Isso é a [[renderizacao|renderização]].

A regra de ouro: **nunca altere o estado direto**. `lista.push(item)` muda o array, mas ele continua sendo o mesmo objeto, e o React não percebe nada. Sempre crie um valor novo:

```tsx
// Acrescentar
lista.push(item)                     // errado
setLista([...lista, item])           // certo

// Remover
lista.splice(i, 1)                   // errado
setLista(lista.filter((x) => x.id !== id))

// Trocar um item
lista[i].feita = true                // errado
setLista(lista.map((x) =>
  x.id === id ? { ...x, feita: true } : x,
))

// Trocar um campo
usuario.nome = 'Ana'                 // errado
setUsuario({ ...usuario, nome: 'Ana' })
```

Em todos os certos, o `set` recebe um array ou objeto **novo**, feito a partir do antigo.

## Listas e condicionais

Para uma lista, use `map`, e dê a cada item uma [[key]]:

```tsx
<ul>
  {livros.map((livro) => (
    <li key={livro.id}>{livro.titulo}</li>
  ))}
</ul>
```

A `key` diz ao React qual item é qual entre uma renderização e outra. Ela precisa ser estável: o `id` do dado. Com o índice do array (`key={index}`), apagar um item do meio faz os de baixo herdarem o estado do de cima: o checkbox marcado pula de linha.

Para mostrar ou esconder:

```tsx
{carregando && <p>Carregando…</p>}
{favorito ? <span>★</span> : <span>☆</span>}
```

O `&&` mostra o que vem depois só quando a condição é verdadeira. O ternário (`? :`) escolhe entre duas opções.

## TypeScript básico

O [[typescript|TypeScript]] é JavaScript com [[tipo|tipos]]. Você diz o que cada coisa é, e o editor avisa na hora quando algo não bate, antes de rodar:

```tsx
let idade: number = 20
idade = 'vinte'  // erro: string não é number
```

| Tipo | Exemplo |
|---|---|
| `string`, `number`, `boolean` | `const nome: string = 'Ana'` |
| Array | `const notas: number[] = [7, 8.5]` |
| Objeto, com `type` | `type Livro = { titulo: string; preco: number }` |
| Campo opcional | `type Props = { favorito?: boolean }` |
| [[union]] de textos | `type Status = 'pendente' \| 'feita'` |

A union é a mais útil no dia a dia: `status` só aceita aqueles textos exatos, então um erro de digitação (`'fieta'`) aparece no editor, e não como bug na tela.

Tipando props e estado:

```tsx
type Props = {
  titulo: string
  preco: number
  favorito?: boolean
}

function CartaoLivro({ titulo, preco }: Props) {
  // ...
}

const [livros, setLivros] = useState<Livro[]>([])
```

Você não precisa tipar tudo. Na maioria das vezes, o TypeScript descobre o tipo sozinho, pela [[inferencia|inferência]]: em `const n = 0`, ele já sabe que `n` é `number`. Tipe as props e os estados que começam vazios (`useState<Livro[]>([])`), e deixe o resto com ele.

## Estado local ou levantar o estado

Cada estado fica no componente mais baixo que precisa dele. Se só o cartão precisa saber se está aberto, o estado é do cartão.

Quando dois componentes precisam do mesmo dado, o estado **sobe** para o pai dos dois, e desce como props:

```
Catalogo           <- favoritos: o estado fica aqui
├── Topo           <- recebe o total de favoritos
└── CartaoItem     <- recebe favorito e
                      aoFavoritar
```

## Exemplo comentado: o catálogo do Entregável 1, em React

O mesmo catálogo, em três componentes. O estado de favoritos fica no `Catalogo`, porque o topo e os cartões dependem dele.

```tsx
// CartaoItem.tsx: só mostra, e avisa quando clicam.
type Props = {
  item: Item
  favorito: boolean
  aoFavoritar: (id: number) => void
}

export function CartaoItem(
  { item, favorito, aoFavoritar }: Props,
) {
  return (
    <article className="rounded-xl border p-4">
      <h3 className="font-semibold">{item.nome}</h3>
      <button
        type="button"
        onClick={() => aoFavoritar(item.id)}
      >
        {favorito ? '★ Favorito' : '☆ Favoritar'}
      </button>
    </article>
  )
}
```

```tsx
// Busca.tsx: o campo é controlado pelo pai.
type PropsBusca = {
  valor: string
  aoMudar: (v: string) => void
}

export function Busca({ valor, aoMudar }: PropsBusca) {
  return (
    <label>
      Buscar
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
      />
    </label>
  )
}
```

```tsx
// Catalogo.tsx: dono dos dados.
export function Catalogo({ itens }: { itens: Item[] }) {
  const [busca, setBusca] = useState('')
  const [favoritos, setFavoritos] =
    useState<number[]>([])

  function alternar(id: number) {
    setFavoritos((atuais) =>
      atuais.includes(id)
        ? atuais.filter((f) => f !== id)
        : [...atuais, id],
    )
  }

  const termo = busca.toLowerCase()
  const visiveis = itens.filter((i) =>
    i.nome.toLowerCase().includes(termo),
  )

  return (
    <main>
      <p>Favoritos: {favoritos.length}</p>
      <Busca valor={busca} aoMudar={setBusca} />
      {visiveis.map((item) => (
        <CartaoItem
          key={item.id}
          item={item}
          favorito={favoritos.includes(item.id)}
          aoFavoritar={alternar}
        />
      ))}
    </main>
  )
}
```

Compare com o JS puro: não existe `desenhar()`, nem `replaceChildren()`, nem a lembrança de atualizar o contador. O contador é `{favoritos.length}`: mudou o estado, ele muda junto. A lista filtrada é calculada a cada renderização, a partir da busca e dos itens.

## Cuidado de segurança

:::seguranca
O React escapa o texto sozinho: `{comentario}` mostra `<script>` como texto, então é seguro. A exceção é o `dangerouslySetInnerHTML`, que volta a abrir a porta para XSS. O nome assusta de propósito: se aparecer num PR, pergunte por quê.
:::

E variáveis de ambiente com prefixo `VITE_` vão parar no JavaScript que o navegador baixa. Qualquer um lê. Nunca coloque segredo nelas: chave secreta fica no back.
