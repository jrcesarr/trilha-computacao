from typing import Annotated, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import Usuario
from ..banco import modelos as db
from ..banco.sessao import sessao
from ..grafo import Estado, estados_desafios, modulo_concluido
from ..publico import visao_publica
from .consultas import concluidos_do_usuario, exigir_liberado, modulo_ou_404

router = APIRouter(tags=["módulos"])


class DesafioNoMapa(BaseModel):
    estado: Estado
    tentativas: int
    desafio: dict[str, Any]


class ModuloSaida(BaseModel):
    id: str
    trilha_id: str
    titulo: str
    ordem: int
    semana: str
    duracao_min: int
    texto: str
    liberado: bool
    concluido: bool
    termos: list[dict[str, Any]]
    desafios: list[DesafioNoMapa]


def mapa_do_modulo(
    db_: Session, usuario: db.Perfil, modulo_id: str, liberado: bool
) -> tuple[list[DesafioNoMapa], bool]:
    desafios = list(
        db_.scalars(select(db.Desafio).where(db.Desafio.modulo_id == modulo_id).order_by(db.Desafio.ordem))
    )
    concluidos = concluidos_do_usuario(db_, usuario.id)
    estados = estados_desafios(
        {d.id: d.dados.get("depende_de", []) for d in desafios}, concluidos, modulo_liberado=liberado
    )
    contagem = dict(
        db_.execute(
            select(db.Tentativa.desafio_id, func.count())
            .where(
                db.Tentativa.usuario_id == usuario.id, db.Tentativa.desafio_id.in_([d.id for d in desafios])
            )
            .group_by(db.Tentativa.desafio_id)
        ).all()
    )
    mapa = [
        DesafioNoMapa(
            estado=estados[d.id],
            tentativas=contagem.get(d.id, 0),
            desafio=visao_publica(d.dados, f"{usuario.id}:{d.id}", acertou=d.id in concluidos),
        )
        for d in desafios
    ]
    concluido = modulo_concluido([d.id for d in desafios if d.obrigatorio], concluidos)
    return mapa, concluido


@router.get("/modulos/{modulo_id}", response_model=ModuloSaida)
def ver_modulo(modulo_id: str, usuario: Usuario, db_: Annotated[Session, Depends(sessao)]):
    m = modulo_ou_404(db_, modulo_id)
    liberado = exigir_liberado(db_, usuario, m.id)
    mapa, concluido = mapa_do_modulo(db_, usuario, m.id, liberado)
    termos = [t.dados for t in db_.scalars(select(db.Termo).where(db.Termo.id.in_(m.termos)))]
    return ModuloSaida(
        id=m.id,
        trilha_id=m.trilha_id,
        titulo=m.titulo,
        ordem=m.ordem,
        semana=m.semana,
        duracao_min=m.duracao_min,
        texto=m.texto,
        liberado=liberado,
        concluido=concluido,
        termos=termos,
        desafios=mapa,
    )
