"""Mutante: o DELETE responde 404 para o pedido de outra pessoa, mas apaga mesmo assim."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import UsuarioAtual
from ..db import sessao
from ..modelos import Pedido, Usuario

router = APIRouter(prefix="/pedidos", tags=["pedidos"])

Db = Annotated[Session, Depends(sessao)]


class PedidoSaida(BaseModel):
    id: int
    descricao: str
    total_centavos: int
    observacao: str


class PedidoEdicao(BaseModel):
    observacao: str


def _saida(p: Pedido) -> PedidoSaida:
    return PedidoSaida(
        id=p.id, descricao=p.descricao, total_centavos=p.total_centavos, observacao=p.observacao
    )


def _buscar(db: Session, pedido_id: int, usuario: Usuario) -> Pedido:
    """O pedido, se for do usuário. O de outra pessoa responde 404, como se não existisse:
    um 403 contaria que aquele id existe."""
    pedido = db.get(Pedido, pedido_id)
    if pedido is None or pedido.dono_id != usuario.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="pedido não encontrado")
    return pedido


@router.get("")
def listar(usuario: UsuarioAtual, db: Db) -> list[PedidoSaida]:
    pedidos = db.scalars(select(Pedido).where(Pedido.dono_id == usuario.id).order_by(Pedido.id))
    return [_saida(p) for p in pedidos]


@router.get("/{pedido_id}")
def ver(pedido_id: int, usuario: UsuarioAtual, db: Db) -> PedidoSaida:
    return _saida(_buscar(db, pedido_id, usuario))


@router.put("/{pedido_id}")
def editar(pedido_id: int, dados: PedidoEdicao, usuario: UsuarioAtual, db: Db) -> PedidoSaida:
    pedido = _buscar(db, pedido_id, usuario)
    pedido.observacao = dados.observacao
    db.commit()
    return _saida(pedido)


@router.delete("/{pedido_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancelar(pedido_id: int, usuario: UsuarioAtual, db: Db) -> Response:
    pedido = db.get(Pedido, pedido_id)
    if pedido is not None and pedido.dono_id != usuario.id:
        db.delete(pedido)
        db.commit()
    db.delete(_buscar(db, pedido_id, usuario))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
