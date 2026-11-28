from typing import Annotated, Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import Usuario
from ..banco import modelos as db
from ..banco.sessao import sessao

router = APIRouter(tags=["dicionário"])


@router.get("/dicionario", response_model=list[dict[str, Any]])
def dicionario(_: Usuario, db_: Annotated[Session, Depends(sessao)]):
    return [t.dados for t in db_.scalars(select(db.Termo).order_by(db.Termo.id))]
