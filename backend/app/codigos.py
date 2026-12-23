"""Códigos de verificação (seção 5 da especificação, tipo `codigo_verificacao`).

O bixo faz alguma coisa fora do site (uma requisição com curl, por exemplo) e recebe um código.
O código é um HMAC do nome do exercício e do usuário do GitHub, com um segredo que só o servidor
tem. Assim cada pessoa tem o seu, e copiar o de um colega não vale: o site confere com o login
de quem enviou.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import re
from typing import Any

from pydantic import BaseModel, ConfigDict, ValidationError

from .correcao import RespostaInvalida, Resultado

EXERCICIOS = {"http"}
"""Exercícios que geram código. O nome liga o desafio (campo `exercicio`) à rota que entrega o código."""


class SemSegredo(RuntimeError):
    """O servidor está sem SEGREDO_CODIGOS, então não gera nem confere códigos."""


def codigo_de(segredo: str, exercicio: str, github: str) -> str:
    """8 caracteres em base32, como `ABCD-EFGH`. 40 bits: chutar não compensa."""
    mensagem = f"{exercicio}:{github.strip().lower()}".encode()
    resumo = hmac.new(segredo.encode(), mensagem, hashlib.sha256).digest()
    texto = base64.b32encode(resumo[:5]).decode()
    return f"{texto[:4]}-{texto[4:]}"


def _normalizar(codigo: str) -> str:
    """Aceita o código com ou sem hífen, com espaços e em minúsculas, do jeito que for colado."""
    return re.sub(r"[^A-Z2-7]", "", codigo.upper())


class _Codigo(BaseModel):
    model_config = ConfigDict(extra="forbid")
    codigo: str


def conferir_codigo(dados: dict[str, Any], resposta: Any, github: str, segredo: str | None) -> Resultado:
    if not segredo:
        raise SemSegredo
    try:
        r = _Codigo.model_validate(resposta)
    except ValidationError as e:
        raise RespostaInvalida("cole o código que você recebeu") from e
    if not github:
        raise RespostaInvalida("seu perfil está sem usuário do GitHub; entre de novo com o GitHub")
    certo = _normalizar(codigo_de(segredo, dados["exercicio"], github))
    return Resultado(hmac.compare_digest(_normalizar(r.codigo), certo))
