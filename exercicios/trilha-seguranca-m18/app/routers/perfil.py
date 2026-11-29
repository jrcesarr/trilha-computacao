from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..auth import UsuarioAtual
from ..db import sessao
from ..vendor import markdownzinho

router = APIRouter(prefix="/perfil", tags=["perfil"])


class PerfilSaida(BaseModel):
    login: str
    nome: str
    bio: str
    bio_html: str


class PerfilEdicao(BaseModel):
    bio: str


@router.get("")
def ver(usuario: UsuarioAtual) -> PerfilSaida:
    return PerfilSaida(
        login=usuario.login, nome=usuario.nome, bio=usuario.bio, bio_html=markdownzinho.para_html(usuario.bio)
    )


@router.put("")
def editar(
    dados: PerfilEdicao, usuario: UsuarioAtual, db: Annotated[Session, Depends(sessao)]
) -> PerfilSaida:
    usuario.bio = dados.bio
    db.add(usuario)
    db.commit()
    return ver(usuario)
