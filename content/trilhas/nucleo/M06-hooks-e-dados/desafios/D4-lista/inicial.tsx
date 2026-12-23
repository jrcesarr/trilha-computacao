import { useQuery } from '@tanstack/react-query'

type Item = { id: number; nome: string }

async function buscarItens(): Promise<Item[]> {
  const r = await fetch('/api/itens')
  return r.json()
}

export function ListaItens() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['itens'],
    queryFn: buscarItens,
  })

  // Mostre "Carregando", "Erro ao carregar" ou "Nenhum item",
  // e, quando houver itens, um <li> com o nome de cada um.
  return <ul></ul>
}
