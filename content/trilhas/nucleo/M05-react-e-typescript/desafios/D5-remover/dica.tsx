// Um exemplo parecido: marcar uma tarefa como feita, sem alterar o array do estado.
function marcarComoFeita(id: number) {
  setTarefas((anteriores) =>
    // map devolve um array NOVO; o objeto da tarefa também é novo ({ ...t, ... })
    anteriores.map((t) => (t.id === id ? { ...t, status: 'feita' } : t)),
  )
}

// E um botão que chama a função com o id daquela linha:
// <button type="button" onClick={() => marcarComoFeita(tarefa.id)}>Feita</button>
