"""D4: o webhook confere a assinatura e processa cada evento uma vez só."""

import hashlib
import hmac
import json

from app.servicos import email

from .conftest import status_do_pedido

SEGREDO = b"segredo-de-teste"


def assinar(corpo: bytes, segredo: bytes = SEGREDO) -> str:
    return hmac.new(segredo, corpo, hashlib.sha256).hexdigest()


def evento(id_evento: str = "evt_1", tipo: str = "pagamento.aprovado", pedido_id: int = 1) -> bytes:
    return json.dumps({"id": id_evento, "tipo": tipo, "pedido_id": pedido_id}).encode()


def enviar(cliente, corpo: bytes, assinatura: str | None):
    cabecalhos = {"Content-Type": "application/json"}
    if assinatura is not None:
        cabecalhos["X-Assinatura"] = assinatura
    return cliente.post("/webhooks/pagamento", content=corpo, headers=cabecalhos)


def test_webhook_assinado_marca_o_pedido_como_pago(cliente):
    corpo = evento()
    r = enviar(cliente, corpo, assinar(corpo))
    assert r.status_code == 200
    assert status_do_pedido(1) == "pago"
    assert len(email.enviados) == 1


def test_webhook_sem_assinatura_e_recusado(cliente):
    r = enviar(cliente, evento(), None)
    assert r.status_code == 401, "sem o cabeçalho X-Assinatura, a rota precisa responder 401"
    assert status_do_pedido(1) == "aguardando", "um webhook sem assinatura não pode mudar o pedido"
    assert email.enviados == []


def test_webhook_com_assinatura_de_outro_segredo_e_recusado(cliente):
    corpo = evento()
    r = enviar(cliente, corpo, assinar(corpo, b"segredo-de-um-atacante"))
    assert r.status_code == 401
    assert status_do_pedido(1) == "aguardando"


def test_corpo_alterado_depois_de_assinado_e_recusado(cliente):
    # O atacante pega um webhook verdadeiro de outro pedido e troca o pedido_id.
    original = evento(pedido_id=2)
    alterado = evento(pedido_id=1)
    r = enviar(cliente, alterado, assinar(original))
    assert r.status_code == 401
    assert status_do_pedido(1) == "aguardando"


def test_evento_repetido_e_processado_uma_vez_so(cliente):
    corpo = evento()
    for _ in range(3):
        r = enviar(cliente, corpo, assinar(corpo))
        assert r.status_code == 200, "o evento repetido também responde 200, senão o serviço reenvia"
    assert len(email.enviados) == 1, f"o mesmo evento chegou 3 vezes e saíram {len(email.enviados)} e-mails"


def test_eventos_diferentes_sao_processados(cliente):
    for id_evento in ("evt_1", "evt_2"):
        corpo = evento(id_evento=id_evento, tipo="pagamento.criado")
        assert enviar(cliente, corpo, assinar(corpo)).status_code == 200
    corpo = evento(id_evento="evt_3")
    assert enviar(cliente, corpo, assinar(corpo)).status_code == 200
    assert status_do_pedido(1) == "pago"
    assert len(email.enviados) == 1
