"""O webhook do pagamento: o serviço chama esta rota quando um pagamento muda de status.

O corpo é um JSON como {"id": "evt_123", "tipo": "pagamento.aprovado", "pedido_id": 1}, e o
cabeçalho X-Assinatura traz o HMAC-SHA256 do corpo, em hexadecimal, feito com WEBHOOK_SEGREDO.
"""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from ..db import sessao
from ..modelos import Pedido
from ..servicos.email import enviar_confirmacao

router = APIRouter()


# D4: esta rota acredita em qualquer um e processa o mesmo evento quantas vezes ele chegar.
# Confira a assinatura (401 se faltar ou não bater) e não processe um evento repetido.
@router.post("/webhooks/pagamento")
async def receber(request: Request, db: Session = Depends(sessao)) -> dict[str, str]:
    evento = await request.json()
    if evento["tipo"] == "pagamento.aprovado":
        pedido = db.get(Pedido, evento["pedido_id"])
        if pedido:
            pedido.status = "pago"
            db.commit()
            enviar_confirmacao(pedido.email, pedido.id)
    return {"status": "recebido"}
