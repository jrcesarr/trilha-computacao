"""Painel do TL (seção 8): liberar, agendar ou fechar módulos e ver onde a turma trava."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import exigir_papel
from ..banco import modelos as db
from ..banco.sessao import sessao
from ..grafo import SituacaoModulo, com_fuso
from .consultas import agora, modulo_ou_404, situacoes

router = APIRouter(prefix="/tl", tags=["tl"])
SoTL = Annotated[db.Perfil, Depends(exigir_papel("tl"))]


class EstatisticaDesafio(BaseModel):
    id: str
    concluiram: int
    media_tentativas: float
    usaram_dica: int


class ModuloTL(BaseModel):
    id: str
    titulo: str
    situacao: SituacaoModulo
    liberado_em: datetime | None
    desafios: list[EstatisticaDesafio]


@router.get("/modulos", response_model=list[ModuloTL])
def modulos_tl(_: SoTL, db_: Annotated[Session, Depends(sessao)]):
    tentativas = {
        did: (total, pessoas)
        for did, total, pessoas in db_.execute(
            select(
                db.Tentativa.desafio_id, func.count(), func.count(db.Tentativa.usuario_id.distinct())
            ).group_by(db.Tentativa.desafio_id)
        )
    }
    progresso = {
        did: (n, dicas)
        for did, n, dicas in db_.execute(
            select(
                db.Progresso.desafio_id,
                func.count(),
                func.count().filter(db.Progresso.usou_dica),
            ).group_by(db.Progresso.desafio_id)
        )
    }
    sit = situacoes(db_)
    desafios: dict[str, list[EstatisticaDesafio]] = {}
    for d in db_.scalars(select(db.Desafio).order_by(db.Desafio.ordem)):
        total, pessoas = tentativas.get(d.id, (0, 0))
        n, dicas = progresso.get(d.id, (0, 0))
        desafios.setdefault(d.modulo_id, []).append(
            EstatisticaDesafio(
                id=d.id,
                concluiram=n,
                media_tentativas=round(total / pessoas, 2) if pessoas else 0,
                usaram_dica=dicas,
            )
        )
    saida = []
    for m in db_.scalars(select(db.Modulo).order_by(db.Modulo.trilha_id, db.Modulo.ordem)):
        situacao, liberado_em = sit.get(m.id, ("fechado", None))
        saida.append(
            ModuloTL(
                id=m.id,
                titulo=m.titulo,
                situacao=situacao,
                liberado_em=com_fuso(liberado_em),
                desafios=desafios.get(m.id, []),
            )
        )
    return saida


class LiberacaoEntrada(BaseModel):
    liberado_em: datetime | None
    """Agora ou no passado: liberar. No futuro: agendar. `null`: fechar."""


@router.put("/liberacoes/{modulo_id}", response_model=ModuloTL)
def definir_liberacao(
    modulo_id: str, entrada: LiberacaoEntrada, tl: SoTL, db_: Annotated[Session, Depends(sessao)]
):
    m = modulo_ou_404(db_, modulo_id)
    lib = db_.get(db.Liberacao, m.id) or db.Liberacao(modulo_id=m.id)
    lib.liberado_em = com_fuso(entrada.liberado_em)
    lib.alterado_por = tl.id
    lib.alterado_em = agora()
    db_.add(lib)
    db_.commit()
    return next(x for x in modulos_tl(tl, db_) if x.id == m.id)
