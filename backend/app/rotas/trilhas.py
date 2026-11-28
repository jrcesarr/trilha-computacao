from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import Usuario
from ..banco import modelos as db
from ..banco.sessao import sessao
from ..grafo import SituacaoModulo, com_fuso, modulo_concluido
from .consultas import concluidos_do_usuario, situacoes

router = APIRouter(tags=["trilhas"])


class ModuloResumo(BaseModel):
    id: str
    titulo: str
    ordem: int
    semana: str
    duracao_min: int
    situacao: SituacaoModulo
    liberado_em: datetime | None
    obrigatorios: int
    obrigatorios_concluidos: int
    concluido: bool


class TrilhaSaida(BaseModel):
    id: str
    nome: str
    descricao: str
    modulos: list[ModuloResumo]


@router.get("/trilhas", response_model=list[TrilhaSaida])
def listar_trilhas(usuario: Usuario, db_: Annotated[Session, Depends(sessao)]):
    concluidos = concluidos_do_usuario(db_, usuario.id)
    sit = situacoes(db_)
    modulos = {m.id: m for m in db_.scalars(select(db.Modulo))}
    obrigatorios: dict[str, list[str]] = {}
    for d in db_.scalars(select(db.Desafio).where(db.Desafio.obrigatorio)):
        obrigatorios.setdefault(d.modulo_id, []).append(d.id)

    saida = []
    for t in db_.scalars(select(db.Trilha).order_by(db.Trilha.id)):
        resumos = []
        for mid in t.ordem_modulos:
            m = modulos.get(mid)
            if m is None:
                continue
            situacao, liberado_em = sit.get(mid, ("fechado", None))
            obr = obrigatorios.get(mid, [])
            resumos.append(
                ModuloResumo(
                    id=m.id,
                    titulo=m.titulo,
                    ordem=m.ordem,
                    semana=m.semana,
                    duracao_min=m.duracao_min,
                    situacao=situacao,
                    liberado_em=com_fuso(liberado_em),
                    obrigatorios=len(obr),
                    obrigatorios_concluidos=sum(d in concluidos for d in obr),
                    concluido=modulo_concluido(obr, concluidos),
                )
            )
        saida.append(TrilhaSaida(id=t.id, nome=t.nome, descricao=t.descricao, modulos=resumos))
    return saida
