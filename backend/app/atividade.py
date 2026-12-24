"""Atividade de uma pessoa por dia: base do bilhete da semana e da página de progresso."""

from __future__ import annotations

from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta, timezone

# Horário de Brasília. Sem horário de verão desde 2019, então um deslocamento fixo basta
# e não depende do banco de fusos do sistema (que falta em imagens Docker enxutas).
FUSO = timezone(timedelta(hours=-3), "BRT")

# Seis semanas inteiras, de segunda a domingo, terminando na semana de hoje.
SEMANAS = 6


@dataclass(frozen=True)
class Dia:
    data: date
    tentativas: int
    concluidos: int


@dataclass(frozen=True)
class Resumo:
    hoje: date
    dias: list[Dia]
    concluidos: int
    media_tentativas: float | None
    dicas_abertas: int
    dias_seguidos: int
    melhor_sequencia: int


def dia_local(momento: datetime) -> date:
    if momento.tzinfo is None:  # SQLite devolve sem fuso; o banco grava em UTC
        momento = momento.replace(tzinfo=UTC)
    return momento.astimezone(FUSO).date()


def _sequencias(ativos: set[date], hoje: date) -> tuple[int, int]:
    """Dias seguidos com atividade até hoje (ou até ontem, se hoje ainda não teve) e a maior sequência."""
    melhor = atual = 0
    anterior: date | None = None
    for d in sorted(ativos):
        atual = atual + 1 if anterior is not None and d - anterior == timedelta(days=1) else 1
        melhor = max(melhor, atual)
        anterior = d

    fim = hoje if hoje in ativos else hoje - timedelta(days=1)
    seguidos = 0
    while fim in ativos:
        seguidos += 1
        fim -= timedelta(days=1)
    return seguidos, melhor


def resumir(
    tentativas: Iterable[tuple[str, datetime, bool]],
    concluidos: Iterable[tuple[str, datetime]],
    dicas_abertas: int,
    agora: datetime,
) -> Resumo:
    """`tentativas`: (desafio, momento, correta), na ordem em que foram enviadas.
    `concluidos`: (desafio, momento)."""
    tentativas = list(tentativas)
    concluidos = list(concluidos)
    hoje = dia_local(agora)
    inicio = hoje - timedelta(days=hoje.weekday() + 7 * (SEMANAS - 1))

    por_dia_t = Counter(dia_local(m) for _, m, _ in tentativas)
    por_dia_c = Counter(dia_local(m) for _, m in concluidos)
    dias = [
        Dia(d, por_dia_t[d], por_dia_c[d]) for d in (inicio + timedelta(days=i) for i in range(7 * SEMANAS))
    ]

    # Tentativas até o primeiro acerto. Reenvios depois dele não contam, como no painel do TL.
    # Vai pela ordem de envio, e não pela hora: a hora do acerto e a do progresso empatam.
    ate_acertar: Counter[str] = Counter()
    acertou: set[str] = set()
    for desafio, _, correta in tentativas:
        if desafio in acertou:
            continue
        ate_acertar[desafio] += 1
        if correta:
            acertou.add(desafio)
    media = round(sum(ate_acertar[d] for d in acertou) / len(acertou), 1) if acertou else None

    seguidos, melhor = _sequencias(set(por_dia_t), hoje)
    return Resumo(hoje, dias, len({d for d, _ in concluidos}), media, dicas_abertas, seguidos, melhor)
