"""Consultas usadas por mais de uma rota."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import PAPEIS_QUE_VEEM_FECHADO
from ..banco import modelos as db
from ..grafo import SituacaoModulo, situacao_modulo


def agora() -> datetime:
    return datetime.now(UTC)


def concluidos_do_usuario(sessao: Session, usuario_id: str) -> set[str]:
    return set(sessao.scalars(select(db.Progresso.desafio_id).where(db.Progresso.usuario_id == usuario_id)))


def situacoes(sessao: Session) -> dict[str, tuple[SituacaoModulo, datetime | None]]:
    """Situação de cada módulo com linha em `liberacoes`. Sem linha, o módulo está fechado."""
    momento = agora()
    return {
        lib.modulo_id: (situacao_modulo(lib.liberado_em, momento), lib.liberado_em)
        for lib in sessao.scalars(select(db.Liberacao))
    }


def pode_ver_fechado(usuario: db.Perfil) -> bool:
    """Monitores, gerentes, diretor e TL veem módulos ainda não liberados, para revisar antes da turma."""
    return usuario.papel in PAPEIS_QUE_VEEM_FECHADO


def modulo_ou_404(sessao: Session, modulo_id: str) -> db.Modulo:
    modulo = sessao.get(db.Modulo, modulo_id)
    if modulo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="módulo não encontrado")
    return modulo


def exigir_liberado(sessao: Session, usuario: db.Perfil, modulo_id: str) -> bool:
    """Devolve se o módulo está liberado; para um bixo, módulo não liberado é 403."""
    lib = sessao.get(db.Liberacao, modulo_id)
    liberado = lib is not None and situacao_modulo(lib.liberado_em, agora()) == "liberado"
    if not liberado and not pode_ver_fechado(usuario):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="este módulo ainda não foi liberado")
    return liberado
