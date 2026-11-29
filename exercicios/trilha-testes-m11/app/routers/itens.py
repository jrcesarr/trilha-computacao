from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import Usuario, usuario_atual
from app.schemas.item import ItemCriar, ItemPublico
from app.services import itens as servico

router = APIRouter(prefix="/itens", tags=["itens"])


@router.get("", response_model=list[ItemPublico])
def listar_itens():
    return servico.listar()


@router.get("/{id}", response_model=ItemPublico)
def buscar_item(id: int):
    item = servico.buscar(id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    return item


@router.post("", response_model=ItemPublico, status_code=status.HTTP_201_CREATED)
def criar_item(dados: ItemCriar, usuario: Annotated[Usuario, Depends(usuario_atual)]):
    return servico.criar(dados, dono_id=usuario.id)


# D6: hoje qualquer pessoa apaga qualquer item, até sem login.
@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def apagar_item(id: int, usuario: Annotated[Usuario, Depends(usuario_atual)]):
    item = servico.buscar(id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    if item.dono_id != usuario.id:
        raise HTTPException(status_code=403, detail="Só o dono apaga o item")
    servico.apagar(id)
