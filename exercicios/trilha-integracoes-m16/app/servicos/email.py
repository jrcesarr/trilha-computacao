"""O envio de e-mail, de mentira: guarda numa lista em vez de chamar um serviço de verdade.

No projeto, aqui ficaria a chamada ao serviço de e-mail transacional, como o Resend.
"""

enviados: list[dict[str, str]] = []


def enviar_confirmacao(email: str, pedido_id: int) -> None:
    enviados.append({"para": email, "assunto": f"Pedido {pedido_id} confirmado"})
