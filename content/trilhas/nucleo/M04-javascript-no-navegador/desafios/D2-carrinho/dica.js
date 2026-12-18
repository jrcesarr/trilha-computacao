// Um exemplo parecido: a média das notas de uma turma.
function mediaDasNotas(alunos) {
  if (alunos.length === 0) return 0
  let soma = 0
  for (const aluno of alunos) {
    soma += aluno.nota
  }
  return soma / alunos.length
}

// O mesmo com reduce: começa em 0 e vai somando cada nota.
const soma = (alunos) => alunos.reduce((acumulado, aluno) => acumulado + aluno.nota, 0)
