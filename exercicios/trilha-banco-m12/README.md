# Catálogo com banco (M12)

O catálogo, agora com as tabelas `usuarios` e `itens` num banco, para os desafios D5 e D6 do M12.

## Rodar

Sem configurar nada, a API usa um arquivo SQLite local (`catalogo.db`):

```bash
uv run alembic upgrade head      # cria as tabelas
uv run fastapi dev app/main.py
```

Para usar o Postgres do seu projeto no Supabase, ponha o endereço de conexão (em **Connect**, no painel) num `.env` e carregue antes de rodar:

```bash
export DATABASE_URL="postgresql+psycopg://postgres.xxxx:SENHA@aws-0-sa-east-1.pooler.supabase.com:5432/postgres"
```

O `.env` nunca vai para o Git.

## Os desafios

Faça cada um numa branch e num PR para a `main` do **seu** repositório. Cada desafio tem o seu job no CI, e o site confere só o do desafio.

| Desafio | O que fazer | Testes |
|---|---|---|
| D5 | Adicionar `prazo` (uma data, opcional) em `itens`: no modelo e numa migration nova | `tests/test_d5_migration.py` |
| D6 | Corrigir a busca de `app/routers/itens.py`, que aceita injeção de SQL | `tests/test_d6_injecao.py` |

Para rodar os testes de um desafio:

```bash
uv run pytest tests/test_d5_migration.py
```

Na sua máquina, os testes usam um SQLite (`testes.db`), apagado e recriado a cada teste. No CI, usam um Postgres de verdade. **Nunca** rode os testes com `DATABASE_URL` apontando para um banco com dados que importam: eles apagam tudo.

Não mude os testes: mude o código até eles passarem.
