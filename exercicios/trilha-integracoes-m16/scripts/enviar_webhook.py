"""Manda um webhook assinado para a sua API local, como o serviço de pagamento faria.

Com a API rodando (uv run --env-file .env fastapi dev app/main.py), em outro terminal:

    uv run --env-file .env python scripts/enviar_webhook.py evt_1 1
    uv run --env-file .env python scripts/enviar_webhook.py evt_1 1 --falso

O primeiro argumento é o id do evento, e o segundo, o id do pedido. Com --falso, assina com
outro segredo, como um atacante faria.
"""

import hashlib
import hmac
import json
import os
import sys

import httpx

id_evento, pedido_id = sys.argv[1], int(sys.argv[2])
segredo = b"segredo-de-um-atacante" if "--falso" in sys.argv else os.environ["WEBHOOK_SEGREDO"].encode()

corpo = json.dumps({"id": id_evento, "tipo": "pagamento.aprovado", "pedido_id": pedido_id}).encode()
assinatura = hmac.new(segredo, corpo, hashlib.sha256).hexdigest()
r = httpx.post(
    "http://localhost:8000/webhooks/pagamento",
    content=corpo,
    headers={"Content-Type": "application/json", "X-Assinatura": assinatura},
)
print(r.status_code, r.text)
