"""Códigos de verificação: a rota do exercício entrega, a tentativa confere."""

import pytest

from app.banco import modelos as db
from app.codigos import EXERCICIOS, SemSegredo, codigo_da_falha, codigo_de, conferir_codigo
from app.config import config
from app.correcao import RespostaInvalida

from .conftest import cabecalho
from .test_rotas import ANA, M01, api, liberar, tentar  # noqa: F401 (api é fixture)

DADOS = {"exercicio": "http"}


def test_codigo_tem_formato_fixo_e_depende_do_login_mas_nao_da_caixa():
    c = codigo_de("s", "http", "Ana")
    assert len(c) == 9 and c[4] == "-"
    assert c == codigo_de("s", "http", "ana ")
    assert c != codigo_de("s", "http", "bia")
    assert c != codigo_de("outro", "http", "ana")


def test_conferir_aceita_o_codigo_colado_de_qualquer_jeito():
    c = codigo_de("s", "http", "ana")
    for colado in (c, c.lower(), c.replace("-", ""), f"  {c} \n"):
        assert conferir_codigo(DADOS, {"codigo": colado}, "ana", "s").correta
    assert not conferir_codigo(DADOS, {"codigo": c}, "bia", "s").correta


def test_conferir_sem_segredo_ou_sem_github():
    with pytest.raises(SemSegredo):
        conferir_codigo(DADOS, {"codigo": "x"}, "ana", None)
    with pytest.raises(RespostaInvalida):
        conferir_codigo(DADOS, {"codigo": "x"}, "", "s")
    with pytest.raises(RespostaInvalida):
        conferir_codigo(DADOS, {"url": "x"}, "ana", "s")


@pytest.fixture
def com_segredo(monkeypatch):
    monkeypatch.setattr(config(), "segredo_codigos", "segredo-de-teste")


def test_rota_do_exercicio_entrega_o_codigo_num_header(api, com_segredo):  # noqa: F811
    r = api.get("/exercicios/http", params={"github": "ana"})
    assert r.status_code == 200
    assert r.headers["x-codigo"] == codigo_de("segredo-de-teste", "http", "ana")
    assert "X-Codigo" in r.json()["mensagem"]
    assert r.headers["x-codigo"] not in r.text  # só no header
    assert api.get("/exercicios/http").status_code == 422
    assert api.get("/exercicios/http", params={"github": "a b"}).status_code == 422
    assert api.post("/exercicios/http", params={"github": "ana"}).status_code == 405


def test_rota_do_exercicio_sem_segredo(api, monkeypatch):  # noqa: F811
    monkeypatch.setattr(config(), "segredo_codigos", None)
    assert api.get("/exercicios/http", params={"github": "ana"}).status_code == 503


def test_tentativa_com_o_codigo(api, sessao, com_segredo):  # noqa: F811
    liberar(api)
    sessao.add(
        db.Desafio(
            id=f"{M01}.D9",
            modulo_id=M01,
            tipo="codigo_verificacao",
            ordem=9,
            obrigatorio=False,
            dados={
                "id": f"{M01}.D9",
                "tipo": "codigo_verificacao",
                "enunciado": "Faça a requisição.",
                "depende_de": [],
                "como_obter": "curl -i {api}/exercicios/http?github={github}",
                "exercicio": "http",
            },
        )
    )
    sessao.commit()

    v = next(
        d["desafio"]
        for d in api.get(f"/modulos/{M01}", headers=ANA).json()["desafios"]
        if d["desafio"]["id"].endswith("D9")
    )
    assert v["suportado"] is True
    assert v["como_obter"].startswith("curl")
    assert "exercicio" not in v

    codigo_da_ana = api.get("/exercicios/http", params={"github": "ana"}).headers["x-codigo"]
    # Copiar o código da Ana não vale para a Bia.
    assert (
        tentar(api, f"{M01}.D9", {"codigo": codigo_da_ana}, headers=cabecalho("u-bia", "bia")).json()[
            "correta"
        ]
        is False
    )
    assert tentar(api, f"{M01}.D9", {"codigo": codigo_da_ana}).json()["correta"] is True


VARIOS = {
    "exercicio": "seguranca",
    "falhas": [
        {"id": "idor", "nome": "Pedido de outra pessoa"},
        {"id": "xss", "nome": "Script no comentário"},
        {"id": "dependencia", "nome": "Dependência vulnerável"},
    ],
    "minimo_certos": 2,
}


def test_varios_codigos_conta_as_falhas_achadas():
    def c(falha: str, github: str = "ana") -> str:
        return codigo_da_falha("s", "seguranca", falha, github)

    def conferir(*codigos: str):
        return conferir_codigo(VARIOS, {"codigos": list(codigos)}, "ana", "s")

    r = conferir(c("idor"), c("xss").lower().replace("-", ""))
    assert r.correta
    assert r.partes == {"Pedido de outra pessoa": True, "Script no comentário": True}
    # Uma só não basta, nem repetida.
    assert not conferir(c("idor"), c("idor")).correta
    # Os códigos da Bia não valem para a Ana, e falha que o desafio não pede também não.
    assert not conferir(c("idor", "bia"), c("xss", "bia")).correta
    assert conferir(c("idor"), c("injecao_sql")).partes == {"Pedido de outra pessoa": True}
    with pytest.raises(RespostaInvalida):
        conferir_codigo(VARIOS, {"codigo": c("idor")}, "ana", "s")
    with pytest.raises(RespostaInvalida):
        conferir_codigo(VARIOS, {"codigos": ["x"] * 21}, "ana", "s")


def test_rota_do_exercicio_de_seguranca(api, com_segredo):  # noqa: F811
    r = api.get("/exercicios/seguranca", params={"github": "ana"})
    assert r.status_code == 200
    codigos = r.json()["codigos"]
    assert set(codigos) == set(EXERCICIOS["seguranca"])
    assert codigos["idor"] == codigo_da_falha("segredo-de-teste", "seguranca", "idor", "ana")
