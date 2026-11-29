# Suporte do M17 (Trilha Comp)

Uma API que classifica chamados de suporte com um LLM: recebe o texto e devolve a categoria, a urgência e um resumo.

- **D4, saída validada** (`app/classificacao.py`): hoje a função acredita em qualquer coisa que o modelo devolver. Ela precisa validar a resposta com um modelo Pydantic, tentar mais uma vez se vier inválida, e mandar para revisão humana se a segunda também vier.
- **D5, avaliação** (`avaliacao/`): escreva pelo menos 10 exemplos com a resposta certa em `exemplos.jsonl` e a função que calcula o placar em `metricas.py`.

Nos testes e no CI, o LLM é simulado (`app/llm_simulado.py`): nenhuma chave, nenhum custo, e sempre o mesmo resultado.

## Testes

```
uv run pytest tests/test_classificacao.py   # D4
uv run pytest tests/test_avaliacao.py       # D5
uv run python scripts/avaliar.py            # o placar dos seus exemplos
```

O CI tem um job para cada desafio, e o site confere só o do desafio que você está entregando. O job do D5 mostra o placar no resumo da execução, na aba Actions.

## Os exemplos

Cada linha de `avaliacao/exemplos.jsonl` é um JSON:

```
{"texto": "Fui cobrado duas vezes este mês.", "categoria": "pagamento", "urgencia": "alta"}
```

As categorias são `acesso`, `pagamento`, `bug`, `duvida` e `sugestao`, e as urgências, `baixa`, `media` e `alta`. Invente os chamados sem nomes, e-mails, telefones ou documentos.

## Com um LLM de verdade (opcional)

Crie uma chave no painel do Groq, copie o `.env.example` para `.env` e rode:

```
uv run --env-file .env fastapi dev app/main.py
```

Cada chamada usa a sua chave. Configure um limite de gasto no painel antes.
