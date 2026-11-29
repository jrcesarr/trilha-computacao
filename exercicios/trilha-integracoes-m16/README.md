# Loja do M16 (Trilha Comp)

Uma API pequena de uma loja, com duas integrações para você consertar:

- **D4, webhook do pagamento** (`app/routers/webhook.py`): hoje a rota acredita em qualquer um e processa o mesmo evento quantas vezes ele chegar. Ela precisa conferir a assinatura e processar cada evento uma vez só.
- **D5, API de frete** (`app/servicos/frete.py`): hoje a chamada espera para sempre e não confere a resposta. Ela precisa de timeout, de nova tentativa no 429 e no 500, e de falhar com `FreteIndisponivel`.

Nenhum serviço de verdade é chamado: nos testes, o webhook é montado e assinado pelo próprio teste, e a API de frete é simulada.

## Como rodar

```
cp .env.example .env
uv run --env-file .env fastapi dev app/main.py
```

Para mandar um webhook assinado para a API local, veja `scripts/enviar_webhook.py`.

## Testes

```
uv run pytest tests/test_webhook.py   # D4
uv run pytest tests/test_frete.py     # D5
```

O CI tem um job para cada desafio, e o site confere só o do desafio que você está entregando.

## O formato do webhook

O corpo é um JSON como `{"id": "evt_123", "tipo": "pagamento.aprovado", "pedido_id": 1}`. O cabeçalho `X-Assinatura` traz o HMAC-SHA256 do corpo, em hexadecimal, feito com o `WEBHOOK_SEGREDO`.

Cada serviço de verdade tem o seu formato, e o do Mercado Pago é diferente deste. A ideia é a mesma: confira na documentação do serviço o que entra na assinatura.
