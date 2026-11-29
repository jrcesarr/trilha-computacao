import { ListaDeTarefas } from './desafio'

teste('A lista mostra as duas tarefas', () => {
  const tela = renderizar(<ListaDeTarefas />)
  const itens = [...tela.querySelectorAll('li')].map((li) => texto(li))
  esperar(itens.length === 2, `Esperava 2 tarefas na lista, e tem ${itens.length}.`)
  esperar(itens[0] === 'Ler o M05 (1) · Feita', `A primeira tarefa mostra "${itens[0]}".`)
  esperar(itens[1] === 'Fazer o D4 (2) · Pendente', `A segunda tarefa mostra "${itens[1]}".`)
})
