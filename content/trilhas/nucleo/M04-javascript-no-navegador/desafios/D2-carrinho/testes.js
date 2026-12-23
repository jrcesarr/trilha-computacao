// Roda depois do seu código. teste(), esperar(), perto(), iguais() e mostrar() vêm do site.

teste('A função totalDoCarrinho existe', () => {
  esperar(typeof totalDoCarrinho === 'function', 'Não achei a função totalDoCarrinho. Não mude o nome dela.')
})

teste('Carrinho vazio custa 0', () => {
  const total = totalDoCarrinho([])
  esperar(total === 0, `Para [], esperava 0 e veio ${mostrar(total)}.`)
})

teste('Soma preço vezes quantidade de cada item', () => {
  const itens = [
    { nome: 'Caderno', preco: 12, quantidade: 2 },
    { nome: 'Caneta', preco: 2.5, quantidade: 4 },
  ]
  const total = totalDoCarrinho(itens)
  esperar(total === 34, `Para 2 cadernos de 12 e 4 canetas de 2,50, esperava 34 e veio ${mostrar(total)}.`)
})

teste('Funciona com centavos', () => {
  const total = totalDoCarrinho([{ nome: 'Bala', preco: 0.1, quantidade: 3 }])
  esperar(typeof total === 'number' && perto(total, 0.3, 0.001), `Para 3 balas de 0,10, esperava 0.3 e veio ${mostrar(total)}.`)
})

teste('Não altera o array que recebeu', () => {
  const itens = [{ nome: 'Caderno', preco: 12, quantidade: 2 }]
  const copia = JSON.stringify(itens)
  totalDoCarrinho(itens)
  esperar(JSON.stringify(itens) === copia, 'Depois de chamar a função, os itens recebidos estavam diferentes.')
})
