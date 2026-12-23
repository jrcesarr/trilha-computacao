# Tarefas da Trilha (M09)

Uma API de tarefas com FastAPI, para os desafios D3 a D6 do M09.

## Rodar

```bash
uv run fastapi dev app/main.py
```

Abra `http://localhost:8000/docs` para testar as rotas pelo navegador.

## Os desafios

Faça um de cada vez, cada um numa branch e num PR para a `main` do **seu** repositório. Cada desafio tem o seu job no CI (aba Actions do PR), e o site confere só o do desafio.

| Desafio | O que fazer | Onde | Testes |
|---|---|---|---|
| D3 | `POST /tarefas` com o modelo `TarefaCriar`, devolvendo 201 | `app/schemas/tarefa.py` e `app/routers/tarefas.py` | `tests/test_d3_criar_tarefa.py` |
| D4 | `GET /tarefas/{id}`, com 404 quando não existe | `app/routers/tarefas.py` | `tests/test_d4_buscar_tarefa.py` |
| D5 | Middleware que adiciona `X-Tempo-Resposta` em toda resposta | `app/main.py` | `tests/test_d5_middleware.py` |
| D6 | Modelo `UsuarioPublico`, para a `senha_hash` nunca sair | `app/schemas/usuario.py` e `app/routers/usuarios.py` | `tests/test_d6_usuario_publico.py` |

Para rodar os testes de um desafio na sua máquina:

```bash
uv run pytest tests/test_d3_criar_tarefa.py
```

Os testes já estão no repositório. Não mude os testes: mude o código até eles passarem.
