"""Quem está chamando a API: lê o token do header Authorization e confere a assinatura.

No projeto de verdade, quem assina o token é o Supabase Auth. Aqui, para o exercício
rodar sem conta, os tokens são assinados com um segredo local (veja gerar_token.py).
"""

import os
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

# Num projeto de verdade, o segredo vem do .env e nunca vai para o Git.
SEGREDO = os.environ.get("SEGREDO_JWT", "segredo-local-so-para-o-exercicio-m11")
AUDIENCIA = "authenticated"

_bearer = HTTPBearer(auto_error=False)


class Usuario(BaseModel):
    id: str
    email: str


def _nao_autenticado(motivo: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=motivo,
        headers={"WWW-Authenticate": "Bearer"},
    )


def usuario_atual(
    credenciais: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> Usuario:
    """Devolve o usuário do token, ou responde 401 se não tem token ou ele não vale."""
    if credenciais is None:
        raise _nao_autenticado("Faça login")
    try:
        dados = jwt.decode(credenciais.credentials, SEGREDO, algorithms=["HS256"], audience=AUDIENCIA)
    except jwt.ExpiredSignatureError:
        raise _nao_autenticado("Sessão expirada")
    except jwt.PyJWTError:
        raise _nao_autenticado("Token inválido")
    return Usuario(id=dados["sub"], email=dados.get("email", ""))
