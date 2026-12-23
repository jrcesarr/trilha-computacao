from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import gerar_token
from ..db import sessao
from ..modelos import Usuario

router = APIRouter(tags=["login"])


class Login(BaseModel):
    login: str
    pin: str


@router.post("/login")
def entrar(dados: Login, db: Annotated[Session, Depends(sessao)]) -> dict[str, str]:
    usuario = db.scalar(select(Usuario).where(Usuario.login == dados.login))
    if usuario is None or usuario.pin != dados.pin:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="usuário ou PIN errado")
    return {"token": gerar_token(usuario.id)}
