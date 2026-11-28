"""Regras de disponibilidade (seção 7 da especificação).

- Desafio disponível = módulo liberado e todos os `depende_de` concluídos.
- Módulo concluído = todos os desafios obrigatórios concluídos.
- Entre módulos, só a liberação do TL bloqueia.
"""

from __future__ import annotations

from collections.abc import Iterable
from datetime import UTC, datetime
from typing import Literal

Estado = Literal["concluido", "disponivel", "bloqueado"]
SituacaoModulo = Literal["liberado", "agendado", "fechado"]


def com_fuso(momento: datetime | None) -> datetime | None:
    """SQLite devolve datas sem fuso; tudo aqui é UTC."""
    if momento is not None and momento.tzinfo is None:
        return momento.replace(tzinfo=UTC)
    return momento


def situacao_modulo(liberado_em: datetime | None, agora: datetime) -> SituacaoModulo:
    liberado_em = com_fuso(liberado_em)
    if liberado_em is None:
        return "fechado"
    return "liberado" if liberado_em <= agora else "agendado"


def estados_desafios(
    dependencias: dict[str, Iterable[str]], concluidos: set[str], *, modulo_liberado: bool = True
) -> dict[str, Estado]:
    estados: dict[str, Estado] = {}
    for desafio_id, deps in dependencias.items():
        if desafio_id in concluidos:
            estados[desafio_id] = "concluido"
        elif modulo_liberado and all(d in concluidos for d in deps):
            estados[desafio_id] = "disponivel"
        else:
            estados[desafio_id] = "bloqueado"
    return estados


def modulo_concluido(obrigatorios: Iterable[str], concluidos: set[str]) -> bool:
    obrigatorios = list(obrigatorios)
    return bool(obrigatorios) and all(d in concluidos for d in obrigatorios)
