// Roda depois do seu código. naRota() abre a tela como se o endereço fosse o caminho dado.
import { Rotas } from './desafio'

const titulo = (tela: HTMLElement) => texto(tela.querySelector('h1'))

teste('O componente Rotas é exportado', () => {
  esperar(typeof Rotas === 'function', 'Não achei o Rotas. Ele precisa ser exportado com export function.')
})

teste('/itens/2 mostra o Caderno', () => {
  const tela = renderizar(naRota('/itens/2', <Rotas />))
  esperar(titulo(tela) === 'Caderno', `Em /itens/2, o <h1> mostra "${titulo(tela)}", e a tela, "${texto(tela)}".`)
})

teste('/itens/3 mostra a Mochila', () => {
  const tela = renderizar(naRota('/itens/3', <Rotas />))
  esperar(titulo(tela) === 'Mochila', `Em /itens/3, o <h1> mostra "${titulo(tela)}".`)
})

teste('Um id que não existe mostra "Item não encontrado"', () => {
  for (const caminho of ['/itens/99', '/itens/abc']) {
    const tela = renderizar(naRota(caminho, <Rotas />))
    esperar(texto(tela).includes('Item não encontrado'), `Em ${caminho}, a tela mostra "${texto(tela)}".`)
  }
})

teste('A página inicial continua funcionando', () => {
  const tela = renderizar(naRota('/', <Rotas />))
  esperar(texto(tela) === 'Início', `Em /, a tela mostra "${texto(tela)}".`)
})
