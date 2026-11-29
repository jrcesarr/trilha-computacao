import { useState } from 'react'

type Props = { nome: string; preco: number }

/** O cartão de um item do catálogo, com o botão de favoritar. */
export function CartaoItem({ nome, preco }: Props) {
  const [favorito, setFavorito] = useState(false)

  return (
    <article>
      <h2>{nome}</h2>
      <p>R$ {preco.toFixed(2)}</p>
      <button type="button" onClick={() => setFavorito(!favorito)}>
        {favorito ? 'Favoritado' : 'Favoritar'}
      </button>
    </article>
  )
}
