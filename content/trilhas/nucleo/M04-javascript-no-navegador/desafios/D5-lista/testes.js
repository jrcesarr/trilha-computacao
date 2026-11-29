const $ = (seletor) => document.querySelector(seletor)
const itens = () => [...$('#lista').querySelectorAll('li')]

function adicionar(texto) {
  $('#novo').value = texto
  $('#adicionar').click()
}

teste('Clicar em Adicionar põe o item na lista', () => {
  adicionar('Pão')
  const li = itens().at(-1)
  esperar(li, 'Depois do clique, não apareceu nenhum <li> dentro do #lista.')
  esperar(li.textContent.trim() === 'Pão', `O item apareceu com o texto ${mostrar(li.textContent)}, e não "Pão".`)
})

teste('Cada clique acrescenta um item, sem apagar os anteriores', () => {
  const antes = itens().length
  adicionar('Leite')
  adicionar('Café')
  esperar(itens().length === antes + 2, `Depois de mais dois cliques, esperava ${antes + 2} itens e tem ${itens().length}.`)
})

teste('O campo fica vazio depois de adicionar', () => {
  adicionar('Arroz')
  esperar($('#novo').value === '', 'O campo continuou com o texto. Limpe o value depois de adicionar.')
})

teste('Campo vazio não adiciona nada', () => {
  const antes = itens().length
  adicionar('   ')
  esperar(itens().length === antes, 'Com o campo vazio (ou só espaços), apareceu um item mesmo assim.')
})

teste('O texto aparece como texto, sem virar HTML', () => {
  adicionar('<b>Queijo</b>')
  const li = itens().at(-1)
  esperar(li && li.textContent.includes('<b>Queijo</b>'), 'O texto com < e > não apareceu igual ao digitado. Use textContent, não innerHTML.')
  esperar(!li.querySelector('b'), 'O texto virou HTML de verdade (apareceu um <b>). Com dado do usuário, use textContent.')
})
