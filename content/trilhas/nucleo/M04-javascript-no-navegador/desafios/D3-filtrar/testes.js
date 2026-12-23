const TAREFAS = () => [
  { titulo: 'Ler o M04', status: 'feita' },
  { titulo: 'Fazer o D3', status: 'pendente' },
  { titulo: 'Abrir o PR', status: 'pendente' },
]

teste('A função filtrarPorStatus existe', () => {
  esperar(typeof filtrarPorStatus === 'function', 'Não achei a função filtrarPorStatus. Não mude o nome dela.')
})

teste('Devolve só as tarefas com o status pedido, na mesma ordem', () => {
  const r = filtrarPorStatus(TAREFAS(), 'pendente')
  esperar(Array.isArray(r), `Esperava um array e veio ${mostrar(r)}.`)
  esperar(
    iguais(r.map((t) => t.titulo), ['Fazer o D3', 'Abrir o PR']),
    `Para 'pendente', esperava Fazer o D3 e Abrir o PR, e veio ${mostrar(r)}.`,
  )
})

teste('Funciona com outro status', () => {
  const r = filtrarPorStatus(TAREFAS(), 'feita')
  esperar(Array.isArray(r) && iguais(r.map((t) => t.titulo), ['Ler o M04']), `Para 'feita', veio ${mostrar(r)}.`)
})

teste('Devolve um array vazio quando nenhuma tarefa tem o status', () => {
  const r = filtrarPorStatus(TAREFAS(), 'arquivada')
  esperar(iguais(r, []), `Esperava [] e veio ${mostrar(r)}.`)
})

teste('Não altera o array que recebeu', () => {
  const tarefas = TAREFAS()
  filtrarPorStatus(tarefas, 'feita')
  esperar(
    iguais(tarefas, TAREFAS()),
    'Depois de filtrar, o array original mudou. Use filter, que devolve um array novo e deixa o original como estava.',
  )
})
