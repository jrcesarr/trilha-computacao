"""Login com usuário e PIN, e o token que vem depois.

O token é o id do usuário assinado com HMAC. O segredo é sorteado quando o app sobe, então
todo token antigo para de valer quando você reinicia.
"""

import hashlib
import hmac
import secrets
from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from .db import sessao
from .modelos import Usuario

_SEGREDO = secrets.token_bytes(32)


def _assinatura(usuario_id: int) -> str:
    return hmac.new(_SEGREDO, str(usuario_id).encode(), hashlib.sha256).hexdigest()


def gerar_token(usuario_id: int) -> str:
    return f"{usuario_id}.{_assinatura(usuario_id)}"


def usuario_atual(
    db: Annotated[Session, Depends(sessao)],
    authorization: Annotated[str, Header()] = "",
) -> Usuario:
    token = authorization.removeprefix("Bearer ").strip()
    id_texto, _, assinatura = token.partition(".")
    if not id_texto.isdigit() or not hmac.compare_digest(assinatura, _assinatura(int(id_texto))):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="faça login")
    usuario = db.get(Usuario, int(id_texto))
    if usuario is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="faça login")
    return usuario


UsuarioAtual = Annotated[Usuario, Depends(usuario_atual)]
