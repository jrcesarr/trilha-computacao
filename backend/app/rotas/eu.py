from fastapi import APIRouter
from pydantic import BaseModel

from ..auth import Usuario

router = APIRouter(tags=["perfil"])


class PerfilSaida(BaseModel):
    id: str
    nome: str
    github: str
    papel: str


@router.get("/eu", response_model=PerfilSaida)
def eu(usuario: Usuario):
    return usuario
