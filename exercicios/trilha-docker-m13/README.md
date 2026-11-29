# Catálogo com Docker (M13)

O catálogo do M12 (a API, o banco e um front bem simples), para o desafio D5 do M13. O código já funciona: falta empacotar.

## O que fazer

Escreva três arquivos na raiz:

1. **`Dockerfile`**, para a imagem da API:
   - parte de `python:3.12-slim` (versão fixa, nunca `latest`);
   - instala as dependências do `pyproject.toml` e do `uv.lock` **antes** de copiar o código, para aproveitar o cache;
   - na hora de rodar, aplica as migrations (`alembic upgrade head`) e sobe a API na porta 8000, ouvindo em `0.0.0.0`.
2. **`.dockerignore`**, para o `.env`, a `.venv` e o `.git` não entrarem na imagem.
3. **`compose.yaml`**, com três serviços:
   - `db`: o Postgres 17, com a senha do `.env`, os dados num volume em `/var/lib/postgresql/data`, e **sem** publicar a porta;
   - `api`: a imagem do `Dockerfile`, com as variáveis do `.env`, na porta 8000, e só depois do `db` estar pronto;
   - `web`: o `nginx` servindo a pasta `web/`, na porta 8080.

## Rodar

```bash
cp .env.example .env          # e troque a senha
docker compose up -d --build
python3 scripts/conferir.py
```

Abra `http://localhost:8080`: a página lista os itens da API (a lista começa vazia). Para ver o que deu errado: `docker compose logs api`.

O CI faz o mesmo: cria um `.env`, sobe o Compose e roda o `scripts/conferir.py`. O site confere o job **D5 compose sobe**.
