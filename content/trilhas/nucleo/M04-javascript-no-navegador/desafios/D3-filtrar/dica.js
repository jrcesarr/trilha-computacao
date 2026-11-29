// Um exemplo parecido: os livros abaixo de um preço.
const livros = [
  { titulo: 'Cálculo', preco: 60 },
  { titulo: 'Física', preco: 45 },
]

// filter chama a função para cada item e devolve um array NOVO com os que deram true.
const baratos = livros.filter((livro) => livro.preco < 50)
// baratos: [{ titulo: 'Física', preco: 45 }]. O array livros continua igual.
