"""Atividade por dia, sequência de dias e média de tentativas."""

from datetime import UTC, date, datetime, timedelta

from app.atividade import FUSO, dia_local, resumir

# Quarta-feira, 15:00 em Brasília.
AGORA = datetime(2027, 4, 14, 18, 0, tzinfo=UTC)


def em(dias_atras: int, hora: int = 12) -> datetime:
    d = AGORA.astimezone(FUSO).date() - timedelta(days=dias_atras)
    return datetime(d.year, d.month, d.day, hora, tzinfo=FUSO)


def test_seis_semanas_de_segunda_a_domingo():
    r = resumir([], [], 0, AGORA)
    assert r.hoje == date(2027, 4, 14)
    assert len(r.dias) == 42
    assert r.dias[0].data.weekday() == 0
    assert r.dias[-1].data == date(2027, 4, 18)  # domingo desta semana
    assert r.media_tentativas is None
    assert (r.dias_seguidos, r.melhor_sequencia) == (0, 0)


def test_dia_no_horario_de_brasilia():
    # 01:00 UTC de quinta ainda é quarta em Brasília.
    assert dia_local(datetime(2027, 4, 15, 1, 0, tzinfo=UTC)) == date(2027, 4, 14)
    # Sem fuso (SQLite), o momento é lido como UTC.
    assert dia_local(datetime(2027, 4, 15, 1, 0)) == date(2027, 4, 14)


def test_conta_por_dia_e_media_ignora_reenvios():
    tentativas = [
        ("D1", em(1, 10), False),
        ("D1", em(1, 11), True),
        ("D1", em(0, 9), True),
        ("D2", em(0, 10), True),
    ]
    concluidos = [("D1", em(1, 11)), ("D2", em(0, 10))]
    r = resumir(tentativas, concluidos, 3, AGORA)
    por_data = {d.data: d for d in r.dias}
    assert (por_data[date(2027, 4, 13)].tentativas, por_data[date(2027, 4, 13)].concluidos) == (2, 1)
    assert (por_data[date(2027, 4, 14)].tentativas, por_data[date(2027, 4, 14)].concluidos) == (2, 1)
    assert r.concluidos == 2
    assert r.media_tentativas == 1.5  # D1 em 2, D2 em 1; o reenvio de hoje no D1 não conta
    assert r.dicas_abertas == 3


def test_sequencia_vale_ate_ontem_e_guarda_a_melhor():
    dias = [1, 2, 3, 6, 7, 8, 9]  # ontem, anteontem, 3 dias atrás; e uma sequência antiga de 4
    r = resumir([("D1", em(d), False) for d in dias], [], 0, AGORA)
    assert r.dias_seguidos == 3
    assert r.melhor_sequencia == 4

    r = resumir([("D1", em(d), False) for d in (2, 3)], [], 0, AGORA)
    assert r.dias_seguidos == 0  # ontem ficou vazio: a sequência quebrou
