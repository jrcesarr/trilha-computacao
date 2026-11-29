import { useState } from 'react'

type Item = { id: number; nome: string }

export function ListaDeCompras({ itensIniciais }: { itensIniciais: Item[] }) {
  const [itens, setItens] = useState(itensIniciais)

  function remover(id: number) {
    // Tire da lista o item com esse id, sem alterar o array que está no estado.
  }

  return (
    <ul>
      {itens.map((item) => (
        <li key={item.id}>
          {item.nome}
          {/* Coloque aqui o botão "Remover", que chama remover(item.id) */}
        </li>
      ))}
    </ul>
  )
}
