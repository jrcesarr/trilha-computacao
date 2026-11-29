# Catálogo da Trilha (M10)

A API do catálogo do M09, agora com login, para os desafios D5 e D6 do M10.

## Rodar

```bash
uv run fastapi dev app/main.py
```

Para chamar as rotas que pedem login, gere um token de teste:

```bash
uv run python gerar_token.py ana
```

No `http://localhost:8000/docs`, clique em **Authorize** e cole o token. Pelo terminal:

```bash
curl -X POST localhost:8000/itens \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"nome": "Caneta", "preco": 2.5}'
```

Os tokens são assinados com um segredo local, só para o exercício. No projeto de verdade, quem assina é o Supabase Auth, e o segredo (ou a chave pública) fica no `.env`.

## Os desafios

Faça cada um numa branch e num PR para a `main` do **seu** repositório. Cada desafio tem o seu job no CI (aba Checks do PR), e o site confere só o do desafio.

| Desafio | O que fazer | Onde | Testes |
|---|---|---|---|
| D5 | Liberar o CORS só para `http://localhost:5173` | `app/main.py` | `tests/test_d5_cors.py` |
| D6 | `DELETE /itens/{id}`: 401 sem login, 403 para quem não é o dono | `app/routers/itens.py` | `tests/test_d6_apagar_so_o_dono.py` |

Para rodar os testes de um desafio:

```bash
uv run pytest tests/test_d5_cors.py
```

Não mude os testes: mude o código até eles passarem.
