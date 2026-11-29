# Um exemplo parecido: contar quantos alunos há em cada turma.

def contar_por_turma(alunos: list[dict]) -> dict[str, int]:
    contagem: dict[str, int] = {}
    for aluno in alunos:
        turma = aluno["turma"]
        if turma not in contagem:
            contagem[turma] = 0
        contagem[turma] += 1
    return contagem


print(contar_por_turma([{"turma": "T29"}, {"turma": "T30"}, {"turma": "T29"}]))
# {'T29': 2, 'T30': 1}
