"""Códigos de verificação (seção 5 da especificação, tipo `codigo_verificacao`).

O bixo faz alguma coisa fora do site (uma requisição com curl, por exemplo) e recebe um código.
O código é um HMAC do nome do exercício e do usuário do GitHub, com um segredo que só o servidor
tem. Assim cada pessoa tem o seu, e copiar o de um colega não vale: o site confere com o login
de quem enviou.

Um exercício pode ter várias falhas para achar (M18). Aí cada falha tem o seu código, e o
desafio pede alguns deles.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import re
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from .correcao import RespostaInvalida, Resultado

EXERCICIOS: dict[str, tuple[str, ...]] = {
    "http": (),
    # M18: o app de exercício esconde um código atrás de cada falha.
    "seguranca": ("idor", "injecao_sql", "xss", "segredo_no_codigo", "dependencia", "forca_bruta"),
}
"""Exercícios que geram código, com as falhas de cada um (vazio: um código só).

O nome liga o desafio (campo `exercicio`) à rota que entrega o código."""


class SemSegredo(RuntimeError):
    """O servidor está sem SEGREDO_CODIGOS, então não gera nem confere códigos."""


def codigo_de(segredo: str, exercicio: str, github: str) -> str:
    """8 caracteres em base32, como `ABCD-EFGH`. 40 bits: chutar não compensa."""
    mensagem = f"{exercicio}:{github.strip().lower()}".encode()
    resumo = hmac.new(segredo.encode(), mensagem, hashlib.sha256).digest()
    texto = base64.b32encode(resumo[:5]).decode()
    return f"{texto[:4]}-{texto[4:]}"


def codigo_da_falha(segredo: str, exercicio: str, falha: str, github: str) -> str:
    return codigo_de(segredo, f"{exercicio}.{falha}", github)


def _normalizar(codigo: str) -> str:
    """Aceita o código com ou sem hífen, com espaços e em minúsculas, do jeito que for colado."""
    return re.sub(r"[^A-Z2-7]", "", codigo.upper())


class _Codigo(BaseModel):
    model_config = ConfigDict(extra="forbid")
    codigo: str


class _Codigos(BaseModel):
    model_config = ConfigDict(extra="forbid")
    codigos: list[str] = Field(max_length=20)


def conferir_codigo(dados: dict[str, Any], resposta: Any, github: str, segredo: str | None) -> Resultado:
    if not segredo:
        raise SemSegredo
    falhas = dados.get("falhas") or []
    try:
        r = (_Codigos if falhas else _Codigo).model_validate(resposta)
    except ValidationError as e:
        raise RespostaInvalida(
            "cole os códigos que você recebeu" if falhas else "cole o código que você recebeu"
        ) from e
    if not github:
        raise RespostaInvalida("seu perfil está sem usuário do GitHub; entre de novo com o GitHub")
    if isinstance(r, _Codigos):
        return _conferir_varios(dados, falhas, r.codigos, github, segredo)
    certo = _normalizar(codigo_de(segredo, dados["exercicio"], github))
    return Resultado(hmac.compare_digest(_normalizar(r.codigo), certo))


def _conferir_varios(
    dados: dict[str, Any], falhas: list[dict[str, str]], codigos: list[str], github: str, segredo: str
) -> Resultado:
    """Conta as falhas diferentes que o bixo achou. Colar o mesmo código duas vezes não conta dobrado.

    As partes têm só as falhas achadas: listar as que faltam entregaria o que procurar.
    """
    enviados = {_normalizar(c) for c in codigos}
    achadas = {}
    for f in falhas:
        certo = _normalizar(codigo_da_falha(segredo, dados["exercicio"], f["id"], github))
        if any(hmac.compare_digest(c, certo) for c in enviados):
            achadas[f["nome"]] = True
    minimo = dados.get("minimo_certos") or len(falhas)
    return Resultado(len(achadas) >= minimo, partes=achadas)
