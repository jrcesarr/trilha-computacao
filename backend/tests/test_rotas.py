"""Testes das rotas da API, com o conteúdo do repositório sincronizado num SQLite em memória."""

from datetime import UTC, datetime, timedelta

import pytest

from app.banco import modelos as db
from app.conteudo.carregar import carregar
from app.conteudo.sincronizar import sincronizar

from .conftest import CONTENT, cabecalho

M01 = "nucleo.M01"
ANA = cabecalho("u-ana", "ana")
TL = cabecalho("u-tl", "tl")


@pytest.fixture
def api(cliente, sessao):
    sincronizar(carregar(CONTENT), sessao)
    sessao.commit()
    cliente.get("/eu", headers=TL)
    sessao.get(db.Perfil, "u-tl").papel = "tl"
    sessao.commit()
    return cliente


def liberar(api, quando=None):
    quando = quando or datetime.now(UTC) - timedelta(minutes=1)
    r = api.put(f"/tl/liberacoes/{M01}", json={"liberado_em": quando.isoformat()}, headers=TL)
    assert r.status_code == 200, r.text
    return r.json()


def tentar(api, desafio, resposta, headers=ANA):
    return api.post(f"/desafios/{desafio}/tentativas", json={"resposta": resposta}, headers=headers)


def respostas_certas_do_m01() -> dict[str, dict]:
    g = {d.id.rsplit(".", 1)[1]: d for d in carregar(CONTENT).modulos[M01].desafios}
    return {
        "D1": {"escolhidas": g["D1"].corretas},
        "D2": {"ordem": g["D2"].ordens_validas[0]},
        "D3": {"pares": {p.esquerda: p.direita for p in g["D3"].pares}},
        "D4": {"escolhidas": g["D4"].corretas},
        "D5": {"escolhidas": g["D5"].corretas},
        "D6": {"linhas": g["D6"].linhas_corretas, "motivo": g["D6"].motivo.corretas},
        "D7": {"escolhidas": g["D7"].analise.corretas},
    }


def test_rotas_exigem_login(api):
    for rota in ("/trilhas", f"/modulos/{M01}", "/dicionario", "/tl/modulos"):
        assert api.get(rota).status_code == 401, rota


def test_trilhas_mostra_modulo_fechado_e_depois_liberado(api):
    m = api.get("/trilhas", headers=ANA).json()[0]["modulos"][0]
    assert m["id"] == M01
    assert m["situacao"] == "fechado"
    assert m["obrigatorios"] == 7
    assert m["obrigatorios_concluidos"] == 0

    liberar(api)
    assert api.get("/trilhas", headers=ANA).json()[0]["modulos"][0]["situacao"] == "liberado"


def test_modulo_agendado(api):
    liberar(api, datetime.now(UTC) + timedelta(days=2))
    assert api.get("/trilhas", headers=ANA).json()[0]["modulos"][0]["situacao"] == "agendado"
    assert api.get(f"/modulos/{M01}", headers=ANA).status_code == 403


def test_bixo_nao_ve_modulo_fechado_mas_tl_ve(api):
    assert api.get(f"/modulos/{M01}", headers=ANA).status_code == 403
    r = api.get(f"/modulos/{M01}", headers=TL)
    assert r.status_code == 200
    assert r.json()["liberado"] is False
    assert {d["estado"] for d in r.json()["desafios"]} == {"bloqueado"}


def test_modulo_inexistente(api):
    assert api.get("/modulos/nucleo.M99", headers=ANA).status_code == 404


def test_pagina_do_modulo_sem_gabarito(api):
    liberar(api)
    r = api.get(f"/modulos/{M01}", headers=ANA)
    assert r.status_code == 200
    corpo = r.text
    assert "corretas" not in corpo and "ordens_validas" not in corpo and "linhas_corretas" not in corpo
    m = r.json()
    estados = {d["desafio"]["id"]: d["estado"] for d in m["desafios"]}
    assert estados[f"{M01}.D1"] == "disponivel"
    assert estados[f"{M01}.D2"] == "bloqueado"  # depende de D1
    assert {t["id"] for t in m["termos"]} >= {"terminal"}


def test_fluxo_de_tentativas(api, sessao):
    liberar(api)

    # D2 depende de D1.
    r = tentar(api, f"{M01}.D2", {"ordem": ["a", "b", "c"]})
    assert r.status_code == 409
    assert r.json()["detail"]["faltando"] == [f"{M01}.D1"]

    errada = tentar(api, f"{M01}.D1", {"escolhidas": ["a"]}).json()
    assert errada["correta"] is False
    assert errada["explicacao_pos"] is None

    certa = tentar(api, f"{M01}.D1", {"escolhidas": ["b"]}).json()
    assert certa["correta"] is True
    assert certa["explicacao_pos"]
    assert certa["estados"][f"{M01}.D1"] == "concluido"
    assert certa["estados"][f"{M01}.D2"] == "disponivel"

    # Acertar de novo não duplica o progresso.
    tentar(api, f"{M01}.D1", {"escolhidas": ["b"]})
    assert sessao.query(db.Progresso).count() == 1
    assert sessao.query(db.Tentativa).count() == 3

    m = api.get(f"/modulos/{M01}", headers=ANA).json()
    d1 = next(d for d in m["desafios"] if d["desafio"]["id"] == f"{M01}.D1")
    assert d1["tentativas"] == 3
    assert d1["desafio"]["explicacao_pos"]

    stats = api.get("/tl/modulos", headers=TL).json()[0]["desafios"][0]
    assert stats == {
        "id": f"{M01}.D1",
        "titulo": "Chegar até a pasta certa",
        "obrigatorio": True,
        "tentaram": 1,
        "concluiram": 1,
        "media_tentativas": 2.0,
        "usaram_dica": 0,
    }


def test_concluir_o_modulo(api):
    liberar(api)
    respostas = respostas_certas_do_m01()

    ultimo = None
    for sufixo in ("D1", "D2", "D3", "D4", "D5", "D6", "D7"):
        ultimo = tentar(api, f"{M01}.{sufixo}", respostas[sufixo]).json()
        assert ultimo["correta"], sufixo
    assert ultimo["modulo_concluido"] is True
    assert api.get("/trilhas", headers=ANA).json()[0]["modulos"][0]["concluido"] is True


def test_resposta_em_formato_errado(api):
    liberar(api)
    assert tentar(api, f"{M01}.D1", {"ordem": ["a"]}).status_code == 422


def test_tentativa_em_modulo_fechado(api):
    assert tentar(api, f"{M01}.D1", {"escolhidas": ["b"]}).status_code == 403
    assert tentar(api, f"{M01}.D1", {"escolhidas": ["b"]}, headers=TL).status_code == 409


def test_so_tl_libera(api):
    assert api.put(f"/tl/liberacoes/{M01}", json={"liberado_em": None}, headers=ANA).status_code == 403
    assert api.get("/tl/modulos", headers=ANA).status_code == 403
    assert api.get("/tl/turma", headers=ANA).status_code == 403


@pytest.mark.parametrize("papel", ["gerente", "diretor"])
def test_gestao_ve_o_painel_mas_nao_libera(api, sessao, papel):
    quem = cabecalho(f"u-{papel}", papel)
    api.get("/eu", headers=quem)
    sessao.get(db.Perfil, f"u-{papel}").papel = papel
    sessao.commit()

    assert api.get("/tl/turma", headers=quem).status_code == 200
    assert api.get("/tl/modulos", headers=quem).status_code == 200
    # Vê o módulo fechado, para acompanhar a revisão antes da turma.
    assert api.get(f"/modulos/{M01}", headers=quem).status_code == 200
    for liberado_em in ("agora", None):
        r = api.put(f"/tl/liberacoes/{M01}", json={"liberado_em": liberado_em}, headers=quem)
        assert r.status_code == 403
    assert api.get("/tl/modulos", headers=TL).json()[0]["situacao"] == "fechado"


def test_monitor_nao_ve_o_painel(api, sessao):
    monitor = cabecalho("u-monitor", "monitor")
    api.get("/eu", headers=monitor)
    sessao.get(db.Perfil, "u-monitor").papel = "monitor"
    sessao.commit()
    assert api.get("/tl/modulos", headers=monitor).status_code == 403


def test_liberar_agora_usa_o_relogio_do_servidor(api):
    antes = datetime.now(UTC)
    r = api.put(f"/tl/liberacoes/{M01}", json={"liberado_em": "agora"}, headers=TL)
    assert r.json()["situacao"] == "liberado"
    assert antes <= datetime.fromisoformat(r.json()["liberado_em"]) <= datetime.now(UTC)


def test_nao_agenda_modulo_ja_liberado(api):
    liberar(api)
    futuro = (datetime.now(UTC) + timedelta(days=1)).isoformat()
    r = api.put(f"/tl/liberacoes/{M01}", json={"liberado_em": futuro}, headers=TL)
    assert r.status_code == 409
    assert api.get(f"/modulos/{M01}", headers=ANA).status_code == 200


def test_reagenda_modulo_agendado(api):
    liberar(api, datetime.now(UTC) + timedelta(days=2))
    assert liberar(api, datetime.now(UTC) + timedelta(days=3))["situacao"] == "agendado"


def test_media_ignora_reenvios_depois_do_acerto(api):
    liberar(api)
    for alternativa in ("a", "b", "b", "a"):
        tentar(api, f"{M01}.D1", {"escolhidas": [alternativa]})
    d1 = api.get("/tl/modulos", headers=TL).json()[0]["desafios"][0]
    assert d1["media_tentativas"] == 2


def test_tl_fecha_de_novo(api):
    liberar(api)
    r = api.put(f"/tl/liberacoes/{M01}", json={"liberado_em": None}, headers=TL)
    assert r.json()["situacao"] == "fechado"


def test_dicionario(api):
    termos = api.get("/dicionario", headers=ANA).json()
    assert "terminal" in {t["id"] for t in termos}


def _com_dica(sessao, desafio_id: str = f"{M01}.D1") -> None:
    d = sessao.get(db.Desafio, desafio_id)
    d.dados = {
        **d.dados,
        "dica": {"texto": "Pense em onde você está.", "arquivo": "D1/dica.sh", "conteudo": "cd .."},
    }
    sessao.commit()


def test_dica_registra_uso_e_vai_para_o_progresso(api, sessao):
    liberar(api)
    _com_dica(sessao)

    v = api.get(f"/modulos/{M01}", headers=ANA).json()["desafios"][0]["desafio"]
    assert v["tem_dica"] is True
    assert "dica" not in v  # o texto só vem quando a pessoa pede

    r = api.post(f"/desafios/{M01}.D1/dica", headers=ANA)
    assert r.json() == {
        "texto": "Pense em onde você está.",
        "arquivo": {"nome": "dica.sh", "conteudo": "cd .."},
    }
    api.post(f"/desafios/{M01}.D1/dica", headers=ANA)  # abrir de novo não duplica
    assert sessao.query(db.DicaAberta).count() == 1

    tentar(api, f"{M01}.D1", {"escolhidas": ["b"]})
    assert sessao.query(db.Progresso).one().usou_dica is True
    assert api.get("/tl/modulos", headers=TL).json()[0]["desafios"][0]["usaram_dica"] == 1


def test_dica_de_desafio_sem_dica_ou_modulo_fechado(api, sessao):
    assert api.post(f"/desafios/{M01}.D1/dica", headers=ANA).status_code == 404
    _com_dica(sessao)
    assert api.post(f"/desafios/{M01}.D1/dica", headers=ANA).status_code == 403


def test_desafio_de_repositorio_pela_rota(api, sessao):
    import httpx

    from app.github import GitHub, github

    from .test_github import ci, pr

    liberar(api)
    sessao.add(
        db.Desafio(
            id=f"{M01}.D9",
            modulo_id=M01,
            tipo="repositorio",
            ordem=9,
            obrigatorio=False,
            dados={
                "id": f"{M01}.D9",
                "tipo": "repositorio",
                "enunciado": "Abra um PR.",
                "depende_de": [],
                "repositorio_modelo": "comp/trilha-git-m2",
                "verificacoes": ["nao_da_main", "ci_verde"],
                "dica": {"texto": "Crie uma branch antes."},
            },
        )
    )
    sessao.commit()

    def responder(req: httpx.Request) -> httpx.Response:
        if "/check-runs" in req.url.path:
            return ci("success")
        return httpx.Response(200, json=pr())

    falso = GitHub(
        None, httpx.Client(base_url="https://api.github.com", transport=httpx.MockTransport(responder))
    )
    api.app.dependency_overrides[github] = lambda: falso

    v = next(
        d
        for d in api.get(f"/modulos/{M01}", headers=ANA).json()["desafios"]
        if d["desafio"]["id"].endswith("D9")
    )
    assert v["desafio"]["repositorio_modelo"] == "comp/trilha-git-m2"
    assert v["desafio"]["suportado"] is True

    url = "https://github.com/comp/trilha-git-m2/pull/7"
    r = tentar(api, f"{M01}.D9", {"url": url}).json()  # ANA entra com o GitHub "ana"; o PR é de "Ana"
    assert r["correta"] is True
    assert r["partes"]["autor"] is True

    outra = tentar(api, f"{M01}.D9", {"url": url}, headers=cabecalho("u-bia", "bia")).json()
    assert outra["correta"] is False  # PR de outra pessoa não vale
    assert outra["partes"]["autor"] is False

    assert tentar(api, f"{M01}.D9", {"url": "não é link"}).status_code == 422


def test_estatisticas_contam_so_bixos(api):
    liberar(api)
    tentar(api, f"{M01}.D1", {"escolhidas": ["b"]}, headers=TL)  # o TL testando não conta
    tentar(api, f"{M01}.D1", {"escolhidas": ["b"]})
    tentar(api, f"{M01}.D1", {"escolhidas": ["a"]}, headers=cabecalho("u-bia", "bia"))

    d1 = api.get("/tl/modulos", headers=TL).json()[0]["desafios"][0]
    assert d1["tentaram"] == 2
    assert d1["concluiram"] == 1
    assert api.get("/tl/turma", headers=TL).json() == {"bixos": 2, "monitores": 0}


def test_concluintes_do_modulo(api):
    liberar(api)
    respostas = respostas_certas_do_m01()
    assert api.get("/tl/modulos", headers=TL).json()[0]["concluiram"] == 0
    for sufixo, resposta in respostas.items():
        tentar(api, f"{M01}.{sufixo}", resposta)
    assert api.get("/tl/modulos", headers=TL).json()[0]["concluiram"] == 1


def test_atividade_do_dia(api):
    liberar(api)
    vazio = api.get("/eu/atividade", headers=ANA).json()
    assert len(vazio["dias"]) == 42
    assert vazio["concluidos"] == 0

    tentar(api, f"{M01}.D1", {"escolhidas": ["a"]})
    tentar(api, f"{M01}.D1", {"escolhidas": ["b"]})
    a = api.get("/eu/atividade", headers=ANA).json()
    hoje = next(d for d in a["dias"] if d["data"] == a["hoje"])
    assert (hoje["tentativas"], hoje["concluidos"]) == (2, 1)
    assert a["concluidos"] == 1
    assert a["media_tentativas"] == 2.0
    assert a["dias_seguidos"] == 1


def test_eu_mostra_quando_entrou(api):
    assert api.get("/eu", headers=ANA).json()["criado_em"]
