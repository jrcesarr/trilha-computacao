from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select, text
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
    """Os itens com o nome do dono: um JOIN entre itens e usuarios."""
    consulta = (
        select(Item.id, Item.nome, Item.preco, Usuario.nome.label("dono"))
        .join(Usuario, Item.dono_id == Usuario.id)
        .order_by(Item.id)
    )
    return [linha._asdict() for linha in db.execute(consulta)]


@router.get("/busca", response_model=list[ItemComDono])
def buscar_itens(nome: str, db: Annotated[Session, Depends(sessao)]):
    """Busca os itens pelo nome exato."""
    sql = f"""
        SELECT itens.id, itens.nome, itens.preco, usuarios.nome AS dono
        FROM itens JOIN usuarios ON usuarios.id = itens.dono_id
        WHERE itens.nome = '{nome}'
        ORDER BY itens.id
    """
    return [linha._asdict() for linha in db.execute(text(sql))]
