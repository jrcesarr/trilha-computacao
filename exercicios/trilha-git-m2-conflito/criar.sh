#!/usr/bin/env bash
# Monta o repositório do M02 D6 com as duas branches em conflito.
# Uso: ./criar.sh <organizacao>
set -euo pipefail

ORG="${1:?Uso: ./criar.sh <organizacao>}"
AQUI="$(cd "$(dirname "$0")" && pwd)"
DESTINO="$(mktemp -d)/trilha-git-m2-conflito"

mkdir -p "$DESTINO"
cp -r "$AQUI/base/." "$DESTINO/"
cd "$DESTINO"
git init -q -b main
git add -A
git commit -q -m "feat: página inicial da turma"

# A branch do colega muda o título e acrescenta um parágrafo.
git switch -q -c feat/boas-vindas
sed -i.bak 's|<h1>Trilha Comp</h1>|<h1>Bem-vindos à Trilha Comp</h1>|' index.html
sed -i.bak 's|<!-- conteudo -->|<p>Este é o primeiro módulo com PR de verdade.</p>|' index.html
rm index.html.bak
git commit -q -am "feat: mensagem de boas-vindas"

# Enquanto isso, a main mudou a mesma linha do título.
git switch -q main
sed -i.bak 's|<h1>Trilha Comp</h1>|<h1>Trilha Comp 2027</h1>|' index.html
rm index.html.bak
git commit -q -am "fix: ano no título"

cat <<FIM
Repositório montado em $DESTINO, com as branches main e feat/boas-vindas.

Para publicar:
  1. Crie no GitHub o repositório público $ORG/trilha-git-m2-conflito, vazio.
  2. cd $DESTINO
     git remote add origin https://github.com/$ORG/trilha-git-m2-conflito.git
     git push -u origin main feat/boas-vindas
  3. Em Settings, marque "Template repository".
FIM
