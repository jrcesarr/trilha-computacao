// O TypeScript aponta 3 erros neste arquivo. Corrija os três sem apagar nenhuma tarefa.
// Rode os testes para ver os erros e em que linha estão.

type Props = {
  titulo: string
  quantidade: number
  status: 'pendente' | 'feita'
}

export function LinhaTarefa({ titulo, quantidade, status }: Props) {
  const rotulo: number = status === 'feita' ? 'Feita' : 'Pendente'
  return (
    <li>
      {titulo} ({quantidade}) · {rotulo}
    </li>
  )
}

export function ListaDeTarefas() {
  return (
    <ul>
      <LinhaTarefa titulo="Ler o M05" quantidade="1" status="feita" />
      <LinhaTarefa titulo="Fazer o D4" quantidade={2} status="andamento" />
    </ul>
  )
}
