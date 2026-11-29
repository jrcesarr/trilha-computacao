import { useEffect, useState } from 'react'

export interface Aviso {
  id: number
  titulo: string
  texto: string
}

const URL_API = 'http://localhost:8000'

async function buscarAvisos(): Promise<Aviso[]> {
  const r = await fetch(`${URL_API}/avisos`)
  if (!r.ok) throw new Error(`a API respondeu ${r.status}`)
  return r.json()
}

/** `buscar` existe para os testes trocarem a API por uma resposta pronta. */
export function Mural({ buscar = buscarAvisos }: { buscar?: () => Promise<Aviso[]> }) {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    buscar().then(setAvisos, () => setErro(true))
  }, [buscar])

  if (erro) return <p role="alert">Não deu para carregar os avisos.</p>
  if (!avisos) return <p>Carregando…</p>
  if (!avisos.length) return <p>Nenhum aviso por enquanto.</p>
  return (
    <ul>
      {avisos.map((a) => (
        <li key={a.id}>
          <h2>{a.titulo}</h2>
          <p>{a.texto}</p>
        </li>
      ))}
    </ul>
  )
}
