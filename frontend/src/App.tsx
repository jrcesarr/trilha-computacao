import { LinhasMetro } from './componentes/LinhasMetro'
import { Marca } from './componentes/Marca'

export default function App() {
  return (
    <>
      <LinhasMetro />
      <main className="mx-auto grid min-h-dvh max-w-xl place-content-center gap-4 p-6">
        <Marca />
        <section className="cartao">
          <h1 className="text-3xl font-bold">Trilha Comp 2027</h1>
          <p className="mt-2 text-suave">Esqueleto do site. As telas chegam nos próximos commits.</p>
        </section>
      </main>
    </>
  )
}
