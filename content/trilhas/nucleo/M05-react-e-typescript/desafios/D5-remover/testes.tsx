import { ListaDeCompras } from './desafio'

const ITENS = () => [
  { id: 1, nome: 'Pão' },
  { id: 2, nome: 'Leite' },
  { id: 3, nome: 'Café' },
]
const nomes = (tela: HTMLElement) => [...tela.querySelectorAll('li')].map((li) => texto(li).replace('Remover', '').trim())
const botaoDe = (tela: HTMLElement, nome: string) =>
  [...tela.querySelectorAll('li')].find((li) => texto(li).includes(nome))?.querySelector('button') ?? null

teste('Cada item tem um botão Remover', () => {
  const tela = renderizar(<ListaDeCompras itensIniciais={ITENS()} />)
  const botoes = [...tela.querySelectorAll('li button')]
  esperar(botoes.length === 3, `Esperava um botão em cada um dos 3 itens, e achei ${botoes.length}.`)
  esperar(botoes.every((b) => texto(b) === 'Remover'), 'Os botões precisam ter o texto "Remover".')
})

teste('Remover tira só aquele item da tela', async () => {
  const tela = renderizar(<ListaDeCompras itensIniciais={ITENS()} />)
  await clicar(botaoDe(tela, 'Leite'))
  esperar(iguais(nomes(tela), ['Pão', 'Café']), `Depois de remover o Leite, a lista mostra ${mostrar(nomes(tela))}.`)
})

teste('Dá para remover um item atrás do outro', async () => {
  const tela = renderizar(<ListaDeCompras itensIniciais={ITENS()} />)
  await clicar(botaoDe(tela, 'Pão'))
  await clicar(botaoDe(tela, 'Café'))
  esperar(iguais(nomes(tela), ['Leite']), `Depois de remover Pão e Café, a lista mostra ${mostrar(nomes(tela))}.`)
})

teste('O array original não é alterado', async () => {
  const itens = ITENS()
  const tela = renderizar(<ListaDeCompras itensIniciais={itens} />)
  await clicar(botaoDe(tela, 'Leite'))
  esperar(itens.length === 3, 'O array recebido em itensIniciais perdeu um item. Crie um array novo (filter) em vez de alterar o do estado.')
})
