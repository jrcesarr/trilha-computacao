# Mural de avisos (M15 da Trilha Comp)

Um projeto pequeno com back e front, ainda sem CI. No desafio D4 do M15, você escreve o workflow do GitHub Actions; no D5, protege a `main`.

## Como rodar

O back, em FastAPI:

```
cd back
uv sync
uv run fastapi dev app/main.py
```

O front, em React com Vite:

```
cd front
npm install
npm run dev
```

## Lint e testes

O que o seu CI vai rodar, para conferir antes na sua máquina:

```
cd back
uv run ruff check .
uv run ruff format --check .
uv run pytest
```

```
cd front
npm run lint
npm test
```

## O desafio

1. Clique em **Use this template** e crie o repositório na sua conta, como público.
2. Numa branch, crie `.github/workflows/ci.yml` com dois jobs, chamados `back` e `front`, que rodam o lint e os testes de cada parte.
3. Abra o PR para a `main` do seu repositório e espere os dois checks ficarem verdes.
4. Em **Settings > Rules > Rulesets**, crie um ruleset para a `main` que exige PR com uma aprovação, exige os checks `back` e `front`, e bloqueia o force push.

O passo a passo está no módulo.
