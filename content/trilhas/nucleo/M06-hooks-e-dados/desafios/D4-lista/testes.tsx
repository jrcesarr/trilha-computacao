// Roda depois do seu código. simularApi() troca o fetch por uma API de mentira.
// comQuery() põe o QueryClientProvider em volta, e aguardar() espera a tela mudar.
import { ListaItens } from './desafio'

const ITENS = [
  { id: 1, nome: 'Caneta azul' },
  { id: 2, nome: 'Caderno' },
]
const nomes = (tela: HTMLElement) => [...tela.querySelectorAll('li')].map((li) => texto(li))

teste('O componente ListaItens é exportado', () => {
  esperar(typeof ListaItens === 'function', 'Não achei o ListaItens. Ele precisa ser exportado com export function.')
})

teste('Mostra "Carregando" enquanto a resposta não chega', async () => {
  simularApi({ '/api/itens': { corpo: ITENS, atraso: 300 } })
  const tela = renderizar(comQuery(<ListaItens />))
  await aguardar(() => texto(tela).includes('Carregando'), `Logo depois de abrir, a tela mostra "${texto(tela)}", sem "Carregando".`, 200)
})

teste('Mostra os itens quando eles chegam', async () => {
  const chamadas = simularApi({ '/api/itens': { corpo: ITENS } })
  const tela = renderizar(comQuery(<ListaItens />))
  await aguardar(
    () => iguais(nomes(tela), ['Caneta azul', 'Caderno']),
    `Esperava os itens Caneta azul e Caderno, cada um num <li>. A tela mostra "${texto(tela)}".`,
  )
  esperar(iguais(chamadas, ['/api/itens']), `A API foi chamada assim: ${mostrar(chamadas)}.`)
})

teste('Mostra "Erro ao carregar" quando a API responde com erro', async () => {
  simularApi({ '/api/itens': { status: 500, corpo: { detail: 'Erro interno' } } })
  const tela = renderizar(comQuery(<ListaItens />))
  await aguardar(
    () => texto(tela).includes('Erro ao carregar'),
    `Com um erro 500, a tela mostra "${texto(tela)}". A buscarItens lança um erro quando r.ok é falso?`,
  )
})

teste('Mostra "Nenhum item" quando a lista vem vazia', async () => {
  simularApi({ '/api/itens': { corpo: [] } })
  const tela = renderizar(comQuery(<ListaItens />))
  await aguardar(() => texto(tela).includes('Nenhum item'), `Com a lista vazia, a tela mostra "${texto(tela)}".`)
})
