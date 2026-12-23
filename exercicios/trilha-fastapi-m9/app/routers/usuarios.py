from fastapi import APIRouter, HTTPException

from app.services import usuarios as servico

router = APIRouter(prefix="/usuarios", tags=["usuarios"])


@router.get("/{id}")
def buscar_usuario(id: int):
    usuario = servico.buscar(id)
    if usuario is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return usuario
