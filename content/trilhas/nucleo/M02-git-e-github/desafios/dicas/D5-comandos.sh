# Troque <seu-usuario> pelo seu usuário do GitHub.
git clone https://github.com/<seu-usuario>/trilha-git-m2.git
cd trilha-git-m2
git switch -c feat/<seu-usuario>

# Edite o turma.md no VS Code (code .) e confira:
git status
git diff

git add turma.md
git commit -m "docs: adiciona <seu nome> na turma"
git push -u origin feat/<seu-usuario>
