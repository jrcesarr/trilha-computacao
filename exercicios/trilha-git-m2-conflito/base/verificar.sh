#!/usr/bin/env bash
# Teste do exercício: sem marcadores de conflito e com exatamente um <h1>.
set -uo pipefail

if grep -nE '^(<<<<<<<|=======|>>>>>>>)' index.html README.md; then
  echo "Sobrou marcador de conflito nas linhas acima. Apague e commite de novo."
  exit 1
fi

titulos=$(grep -c '<h1>' index.html)
if [ "$titulos" != 1 ]; then
  echo "O index.html precisa ter exatamente um <h1>, e tem $titulos."
  exit 1
fi

echo "Tudo certo: sem marcadores de conflito e com um título só."
