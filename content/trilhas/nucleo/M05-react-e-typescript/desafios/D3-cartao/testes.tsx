// Roda depois do seu código. renderizar(), texto(), esperar() e teste() vêm do site.
import { CartaoItem } from './desafio'

teste('O componente CartaoItem é exportado', () => {
  esperar(typeof CartaoItem === 'function', 'Não achei o CartaoItem. Ele precisa ser exportado com export function.')
})

teste('Mostra o nome num h3', () => {
  const tela = renderizar(<CartaoItem nome="Caneta azul" preco={2.5} />)
  const h3 = tela.querySelector('h3')
  esperar(h3, 'Não achei um <h3> no cartão.')
  esperar(texto(h3) === 'Caneta azul', `O <h3> mostra "${texto(h3)}", e não "Caneta azul".`)
})

teste('Mostra o preço como R$ 2,50', () => {
  const tela = renderizar(<CartaoItem nome="Caneta azul" preco={2.5} />)
  esperar(texto(tela).includes('R$ 2,50'), `Esperava ver "R$ 2,50" no cartão, e ele mostra: "${texto(tela)}".`)
  const outro = renderizar(<CartaoItem nome="Caderno" preco={12} />)
  esperar(texto(outro).includes('R$ 12,00'), `Para o preço 12, esperava "R$ 12,00", e ele mostra: "${texto(outro)}".`)
})

teste('Sem favorito, não mostra a estrela', () => {
  const tela = renderizar(<CartaoItem nome="Caneta azul" preco={2.5} />)
  esperar(!texto(tela).includes('Favorito'), 'Sem a prop favorito, o cartão não deveria mostrar "★ Favorito".')
})

teste('Com favorito, mostra ★ Favorito', () => {
  const tela = renderizar(<CartaoItem nome="Caneta azul" preco={2.5} favorito />)
  esperar(texto(tela).includes('★ Favorito'), `Com favorito, esperava ver "★ Favorito", e o cartão mostra: "${texto(tela)}".`)
})
