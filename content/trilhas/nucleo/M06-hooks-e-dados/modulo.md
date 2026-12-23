---
id: nucleo.M06
titulo: Hooks e dados
trilha: nucleo
ordem: 6
semana: "1º bim · S6"
duracao_min: 180
termos: [hook, regras-dos-hooks, efeito, lista-de-dependencias, hook-proprio, estado-do-servidor, cache, tanstack-query, rota, parametro-de-rota, input-controlado, localstorage]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o que é um hook e as regras dos hooks.
2. Usar `useEffect` com a lista de dependências certa, e saber quando não usar.
3. Buscar dados de uma API e tratar os estados de carregando, erro e vazio.
4. Criar um hook próprio para reaproveitar lógica.
5. Usar o TanStack Query para dados que vêm do servidor.
6. Criar rotas com o React Router, incluindo rota com parâmetro.

## O que é um hook

No M05, o catálogo tinha os itens escritos no próprio código. Num projeto de verdade, eles vêm de uma API, a página tem mais de uma tela e há formulários. Tudo isso passa por **hooks**.

Um [[hook]] é uma função que começa com `use` e dá ao componente acesso a um recurso do React. Você já usou um: `useState`. Neste módulo entram `useEffect`, os hooks de bibliotecas (`useQuery`, `useParams`) e os hooks que você mesmo escreve.

As [[regras-dos-hooks|regras dos hooks]] são duas:

1. Chame hooks só no topo do componente (ou de outro hook).
2. Nunca dentro de `if`, laço ou função comum.

```tsx
function Perfil({ logado }: { logado: boolean }) {
  // Errado: em algumas renderizações o hook
  // não roda, e a ordem dos hooks muda.
  if (logado) {
    const [nome, setNome] = useState('')
  }
}
```

Por que isso importa: o React não sabe o nome das suas variáveis. Ele guarda o estado de cada hook pela **ordem** em que eles são chamados. Se um hook às vezes roda e às vezes não, o segundo `useState` recebe o valor do primeiro. Se precisa de uma condição, chame o hook sempre e ponha o `if` dentro dele ou depois dele.

## useEffect

O `useEffect` serve para sincronizar o componente com algo de fora do React: a rede, um timer, o título da aba. Esse "algo de fora" é o [[efeito]].

```tsx
useEffect(() => {
  document.title = `${total} itens no carrinho`
}, [total])
```

O segundo argumento é a [[lista-de-dependencias|lista de dependências]]. Ela diz quando o efeito roda de novo:

| Lista | Quando o efeito roda |
|---|---|
| sem lista | Depois de toda renderização |
| `[]` | Só uma vez, quando o componente aparece |
| `[id]` | Quando aparece e sempre que o `id` mudar |

A regra prática: tudo o que o efeito usa e pode mudar (props, estado) entra na lista. O editor, com o ESLint do React, avisa quando falta algo.

Se o efeito liga algo que precisa ser desligado, ele devolve uma **função de limpeza**. O React a chama antes de rodar o efeito de novo e quando o componente sai da tela:

```tsx
useEffect(() => {
  const id = setInterval(() => {
    setSegundos((s) => s + 1)
  }, 1000)
  // Sem a limpeza, o timer continua mesmo
  // depois que o relógio sai da tela.
  return () => clearInterval(id)
}, [])
```

## Quando não usar useEffect

Se um valor dá para calcular a partir das props ou do estado, ele não precisa de efeito nem de estado próprio. Calcule direto na renderização:

```tsx
// Desnecessário: um estado e um efeito a mais,
// e a tela renderiza duas vezes.
const [visiveis, setVisiveis] = useState<Item[]>([])
useEffect(() => {
  setVisiveis(itens.filter((i) => i.preco <= limite))
}, [itens, limite])

// Certo: calculado a cada renderização.
const visiveis = itens.filter((i) => i.preco <= limite)
```

O catálogo do M05 já fazia assim. `useEffect` é para o que está fora do React, não para ligar um estado a outro.

## Buscar dados à mão

Para buscar dados de uma API com o que você já sabe, são três estados e um efeito:

```tsx
function ListaItens() {
  const [itens, setItens] = useState<Item[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    fetch('/api/itens')
      .then((r) => {
        if (!r.ok) throw new Error('falhou')
        return r.json()
      })
      .then(setItens)
      .catch(() => setErro(true))
      .finally(() => setCarregando(false))
  }, [])

  if (carregando) return <p>Carregando…</p>
  if (erro) return <p>Não deu para carregar.</p>
  if (itens.length === 0) return <p>Nenhum item.</p>
  return <ul>{/* ... */}</ul>
}
```

Funciona, mas repare em quanta coisa: e isso sem cache, sem recarregar quando a rede volta, sem cuidar de quem troca de tela no meio da busca. Agora imagine esse bloco em toda tela que busca dados.

Os quatro `return` no fim valem para qualquer jeito de buscar: toda lista que vem da rede tem **carregando**, **erro**, **vazio** e **com dados**. Esquecer o vazio é o mais comum: a tela fica em branco e ninguém sabe se quebrou.

## Hooks próprios

Quando a mesma lógica com hooks aparece em vários componentes, ela vira um [[hook-proprio|hook próprio]]: uma função sua, com nome começando por `use`, que chama outros hooks.

```tsx
function useAlternar(inicial = false) {
  const [ligado, setLigado] = useState(inicial)
  const alternar = () => setLigado((l) => !l)
  return { ligado, alternar }
}

function Menu() {
  const { ligado, alternar } = useAlternar()
  // ...
}
```

As regras são as mesmas: só no topo. Cada componente que chama `useAlternar` ganha o **seu próprio** estado. O hook reaproveita a lógica, não os dados.

## TanStack Query

Existem dois tipos de estado. O **estado local** é da tela: o texto da busca, se o menu está aberto. O [[estado-do-servidor|estado do servidor]] é uma cópia de algo que mora no back: a lista de clientes, o perfil. Ele pode ficar velho, precisa ser buscado e pode falhar.

O [[tanstack-query|TanStack Query]] cuida do estado do servidor. É o que a Comp usa, e o que este site usa:

```tsx
import { useQuery } from '@tanstack/react-query'

async function buscarItens(): Promise<Item[]> {
  const r = await fetch('/api/itens')
  if (!r.ok) throw new Error('falhou')
  return r.json()
}

function ListaItens() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['itens'],
    queryFn: buscarItens,
  })

  if (isPending) return <p>Carregando…</p>
  if (isError) return <p>Não deu para carregar.</p>
  if (data.length === 0) return <p>Nenhum item.</p>
  return <ul>{/* ... */}</ul>
}
```

- `queryKey` é o nome dos dados no [[cache]]. Duas telas com `['itens']` dividem a mesma busca, e a segunda já abre com os dados.
- `queryFn` é a função que busca. Ela precisa lançar um erro quando a resposta não é `ok`: o `fetch` só falha sozinho quando nem há resposta.
- Carregando, erro, cache, nova tentativa e recarregar quando a aba volta vêm de graça.

Para enviar dados (criar, editar, apagar), use `useMutation`, e depois avise que a lista mudou:

```tsx
const cliente = useQueryClient()
const criar = useMutation({
  mutationFn: (novo: NovoItem) =>
    fetch('/api/itens', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(novo),
    }),
  onSuccess: () =>
    cliente.invalidateQueries({ queryKey: ['itens'] }),
})

// No formulário: criar.mutate({ nome: 'Caneta' })
```

O `useQuery` precisa de um `QueryClientProvider` em volta do app, uma vez só, no `main.tsx`.

## Rotas

Uma [[rota]] liga um endereço a uma tela. Com o React Router, trocar de tela não recarrega a página:

```tsx
import { BrowserRouter, Link, Route, Routes }
  from 'react-router'

function App() {
  return (
    <BrowserRouter>
      <nav>
        <Link to="/">Início</Link>
        <Link to="/itens">Itens</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/itens" element={<Catalogo />} />
        <Route
          path="/itens/:id"
          element={<Detalhe />}
        />
      </Routes>
    </BrowserRouter>
  )
}
```

O `:id` é um [[parametro-de-rota|parâmetro de rota]]: em `/itens/42`, ele vale `'42'`. A tela lê com `useParams`:

```tsx
import { useParams } from 'react-router'

function Detalhe() {
  const { id } = useParams()
  const item = ITENS.find((i) => i.id === Number(id))
  if (!item) return <p>Item não encontrado.</p>
  return <h1>{item.nome}</h1>
}
```

O parâmetro chega sempre como texto. Para comparar com um id numérico, converta com `Number`. E trate o id que não existe: qualquer um pode digitar `/itens/abc` na barra de endereço.

Use `Link` em vez de `<a href>` para navegar dentro do app. O `<a>` recarrega a página inteira e perde o estado.

## Formulários

Um [[input-controlado|input controlado]] tem o valor no estado do React: `value` vem do estado, e o `onChange` atualiza o estado.

```tsx
function NovoItem({ aoCriar }: Props) {
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')

  function enviar(e: React.FormEvent) {
    // Sem isto, o navegador recarrega a página.
    e.preventDefault()
    if (nome.trim() === '') {
      setErro('Dê um nome ao item.')
      return
    }
    aoCriar(nome.trim())
    setNome('')
  }

  return (
    <form onSubmit={enviar}>
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      {erro && <p role="alert">{erro}</p>}
      <button>Adicionar</button>
    </form>
  )
}
```

A validação no front é para ajudar quem usa: avisa na hora, sem ida ao servidor. Ela não protege nada, porque qualquer um manda uma requisição direto para a API, sem passar pelo seu formulário. A validação de verdade fica no back (M09).

## Exemplo comentado: o catálogo com API, detalhe e cadastro

O catálogo do M05 agora busca os itens de uma API, ganha a página `/itens/:id` e um formulário de cadastro.

```tsx
// api.ts: as funções que falam com o back.
export type Item = { id: number; nome: string }

async function pedir<T>(
  caminho: string,
  init?: RequestInit,
) {
  const r = await fetch(caminho, init)
  if (!r.ok) throw new Error(`Erro ${r.status}`)
  return (await r.json()) as T
}

export const buscarItens = () =>
  pedir<Item[]>('/api/itens')
export const buscarItem = (id: string) =>
  pedir<Item>(`/api/itens/${id}`)
export const criarItem = (nome: string) =>
  pedir<Item>('/api/itens', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ nome }),
  })
```

```tsx
// Catalogo.tsx: a lista e o formulário.
export function Catalogo() {
  const cliente = useQueryClient()
  const itens = useQuery({
    queryKey: ['itens'],
    queryFn: buscarItens,
  })
  const criar = useMutation({
    mutationFn: criarItem,
    // A lista mudou: busca de novo.
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: ['itens'] })
    },
  })

  if (itens.isPending) return <p>Carregando…</p>
  if (itens.isError) return <p>Deu erro.</p>

  return (
    <main>
      <NovoItem aoCriar={criar.mutate} />
      {itens.data.length === 0 && <p>Nenhum item.</p>}
      <ul>
        {itens.data.map((item) => (
          <li key={item.id}>
            <Link to={`/itens/${item.id}`}>
              {item.nome}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
```

```tsx
// Detalhe.tsx: lê o id da rota e busca o item.
export function Detalhe() {
  const { id = '' } = useParams()
  const item = useQuery({
    // O id entra na chave: cada item tem seu cache.
    queryKey: ['itens', id],
    queryFn: () => buscarItem(id),
  })

  if (item.isPending) return <p>Carregando…</p>
  if (item.isError) return <p>Item não encontrado.</p>
  return <h1>{item.data.nome}</h1>
}
```

Repare no que **não** tem: nenhum `useEffect`, nenhum `setCarregando`. Depois do cadastro, o `invalidateQueries` faz a lista buscar de novo sozinha. E o `id` na `queryKey` faz a tela trocar de item quando a rota muda.

## Cuidado de segurança

:::seguranca
O [[localstorage|localStorage]] pode ser lido por qualquer script da página. Se um token de login fica lá, um [[xss|XSS]] rouba a sessão. Por isso o login usa a biblioteca do provedor (Supabase Auth, no M10), e a regra do M04 continua: nada de `innerHTML` com dado de fora.

E nunca chame do front uma API que exige chave secreta. Tudo o que está no front, qualquer um lê no DevTools. A chamada passa pelo back, que guarda a chave.
:::
