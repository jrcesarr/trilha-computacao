import { Route, Routes, useParams } from 'react-router'

const ITENS = [
  { id: 1, nome: 'Caneta azul' },
  { id: 2, nome: 'Caderno' },
  { id: 3, nome: 'Mochila' },
]

export function Detalhe() {
  // Leia o id da rota e mostre o nome do item num <h1>.
  // Sem item com esse id, mostre "Item não encontrado".
  return <p>Item não encontrado</p>
}

export function Rotas() {
  return (
    <Routes>
      <Route path="/" element={<p>Início</p>} />
      {/* Crie aqui a rota /itens/:id, que mostra o Detalhe */}
    </Routes>
  )
}
