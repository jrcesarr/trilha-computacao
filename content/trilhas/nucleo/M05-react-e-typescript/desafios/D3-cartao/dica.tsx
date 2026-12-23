// Um exemplo parecido: o cartão de um aluno, com props tipadas e uma opcional.
type PropsAluno = {
  nome: string
  nota: number
  monitor?: boolean // o ? deixa opcional: quem usa o componente pode não passar
}

export function CartaoAluno({ nome, nota, monitor }: PropsAluno) {
  return (
    <article>
      <h3>{nome}</h3>
      <p>Nota {nota.toFixed(1).replace('.', ',')}</p>
      {monitor && <p>Monitor</p>}
    </article>
  )
}
