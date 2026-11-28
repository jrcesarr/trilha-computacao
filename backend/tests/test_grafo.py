from datetime import UTC, datetime, timedelta

from app.grafo import estados_desafios, modulo_concluido, situacao_modulo

GRAFO = {"D1": [], "D2": ["D1"], "D3": [], "D4": ["D2", "D3"]}


def test_estados_iniciais():
    assert estados_desafios(GRAFO, set()) == {
        "D1": "disponivel",
        "D2": "bloqueado",
        "D3": "disponivel",
        "D4": "bloqueado",
    }


def test_dependencia_concluida_libera():
    e = estados_desafios(GRAFO, {"D1", "D2"})
    assert e["D2"] == "concluido"
    assert e["D4"] == "bloqueado"  # ainda falta D3
    assert estados_desafios(GRAFO, {"D1", "D2", "D3"})["D4"] == "disponivel"


def test_modulo_fechado_bloqueia_tudo_que_nao_foi_concluido():
    e = estados_desafios(GRAFO, {"D1"}, modulo_liberado=False)
    assert e == {"D1": "concluido", "D2": "bloqueado", "D3": "bloqueado", "D4": "bloqueado"}


def test_modulo_concluido():
    assert modulo_concluido(["D1", "D2"], {"D1", "D2", "D9"})
    assert not modulo_concluido(["D1", "D2"], {"D1"})
    assert not modulo_concluido([], set())


def test_situacao_do_modulo():
    agora = datetime(2027, 3, 1, 12, tzinfo=UTC)
    assert situacao_modulo(None, agora) == "fechado"
    assert situacao_modulo(agora - timedelta(days=1), agora) == "liberado"
    assert situacao_modulo(agora + timedelta(days=1), agora) == "agendado"
    assert situacao_modulo(datetime(2027, 1, 1), agora) == "liberado"  # sem fuso, como vem do SQLite
