from datetime import date, datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..atividade import resumir
from ..auth import Usuario
from ..banco import modelos as db
from ..banco.sessao import sessao
from .consultas import agora

router = APIRouter(tags=["perfil"])


class PerfilSaida(BaseModel):
    id: str
    nome: str
    github: str
    papel: str
    criado_em: datetime


@router.get("/eu", response_model=PerfilSaida)
def eu(usuario: Usuario):
    return usuario


class DiaSaida(BaseModel):
    data: date
    tentativas: int
    concluidos: int


class AtividadeSaida(BaseModel):
    hoje: date
    dias: list[DiaSaida]
    """Seis semanas, de segunda a domingo, a última sendo a de hoje. Datas no horário de Brasília."""
    concluidos: int
    media_tentativas: float | None
    """Tentativas até acertar, por desafio concluído."""
    dicas_abertas: int
    dias_seguidos: int
    melhor_sequencia: int


@router.get("/eu/atividade", response_model=AtividadeSaida)
def atividade(usuario: Usuario, db_: Annotated[Session, Depends(sessao)]):
    t, p, d = db.Tentativa, db.Progresso, db.DicaAberta
    tentativas = db_.execute(
        select(t.desafio_id, t.criado_em, t.correta).where(t.usuario_id == usuario.id).order_by(t.id)
    ).tuples()
    concluidos = db_.execute(select(p.desafio_id, p.concluido_em).where(p.usuario_id == usuario.id)).tuples()
    dicas = db_.scalar(select(func.count()).select_from(d).where(d.usuario_id == usuario.id))
    return resumir(tentativas, concluidos, dicas or 0, agora())
