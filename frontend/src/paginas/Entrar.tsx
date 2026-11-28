import { IconeGitHub } from '../componentes/IconeGitHub'
import { Navigate } from 'react-router'
import { useSessao } from '../auth/contexto'
import { Marca } from '../componentes/Marca'

export function Entrar() {
  const { sessao, carregando, entrar } = useSessao()
  if (!carregando && sessao) return <Navigate to="/" replace />

  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-6 p-6">
      <Marca />
      <section className="cartao">
        <span className="chip">
          <i aria-hidden className="size-2 rounded-full bg-menta" /> Treinamento 2027
        </span>
        <h1 className="mt-4 text-[clamp(28px,4vw,38px)] leading-[1.08] font-bold">
          Do terminal à segurança, uma estação por vez.
        </h1>
        <p className="mt-3 text-suave">
          Entre com a sua conta do GitHub. É a mesma que você vai usar nos desafios de repositório.
        </p>
        <button type="button" className="botao-primario mt-6 w-full" onClick={entrar}>
          <IconeGitHub className="size-5" /> Entrar com GitHub
        </button>
      </section>
    </main>
  )
}
