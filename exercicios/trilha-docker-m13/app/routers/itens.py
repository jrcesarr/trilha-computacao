from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.banco import sessao
from app.modelos import Item, Usuario

router = APIRouter(prefix="/itens", tags=["itens"])


class ItemComDono(BaseModel):
    id: int
    nome: str
    preco: Decimal
    dono: str


@router.get("", response_model=list[ItemComDono])
def listar_itens(db: Annotated[Session, Depends(sessao)]):
    consulta = (
        select(Item.id, Item.nome, Item.preco, Usuario.nome.label("dono"))
        .join(Usuario, Item.dono_id == Usuario.id)
        .order_by(Item.id)
    )
    return [linha._asdict() for linha in db.execute(consulta)]
