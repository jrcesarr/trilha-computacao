"""D4: a resposta do LLM é validada com Pydantic, com uma nova tentativa e revisão humana."""

import json

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.llm import cliente_llm, modelo_llm
from app.llm_simulado import RespostasFixas
from app.main import app

try:
    from app.classificacao import Classificacao, classificar
except ImportError:  # ainda não existe: os testes falham com uma mensagem clara
    Classificacao = None
    from app.classificacao import classificar


def resposta(**campos) -> str:
    base = {"categoria": "bug", "urgencia": "alta", "resumo": "O botão de salvar dá erro."}
    return json.dumps(base | campos)


@pytest.fixture(autouse=True)
def precisa_do_modelo():
    assert Classificacao is not None, "crie o modelo Pydantic Classificacao em app/classificacao.py"


def test_o_modelo_aceita_uma_classificacao_valida():
    c = Classificacao.model_validate({"categoria": "acesso", "urgencia": "baixa", "resumo": "Esqueceu a senha."})
    assert (c.categoria, c.urgencia) == ("acesso", "baixa")


@pytest.mark.parametrize(
    "campos",
    [
        {"categoria": "financeiro"},
        {"urgencia": "urgentissima"},
        {"resumo": "x" * 201},
    ],
    ids=["categoria fora da lista", "urgência fora da lista", "resumo longo demais"],
)
def test_o_modelo_recusa_valores_fora_do_combinado(campos):
    with pytest.raises(ValidationError):
        Classificacao.model_validate_json(resposta(**campos))


def test_o_modelo_recusa_campo_faltando():
    with pytest.raises(ValidationError):
        Classificacao.model_validate({"categoria": "bug", "urgencia": "alta"})


def test_resposta_valida_vira_classificacao():
    llm = RespostasFixas(resposta())
    c = classificar("O botão de salvar dá erro", llm, "simulado")
    assert isinstance(c, Classificacao), "classificar precisa devolver uma Classificacao, e não um dict"
    assert c.categoria == "bug"
    assert len(llm.chamadas) == 1


def test_json_invalido_tenta_de_novo():
    llm = RespostasFixas("Claro! Aqui está a classificação: bug, alta.", resposta())
    c = classificar("O botão de salvar dá erro", llm, "simulado")
    assert isinstance(c, Classificacao)
    assert len(llm.chamadas) == 2, "com a primeira resposta inválida, tente mais uma vez"


def test_duas_respostas_invalidas_vao_para_revisao_humana():
    llm = RespostasFixas(resposta(categoria="financeiro"))
    assert classificar("Quero meu dinheiro de volta", llm, "simulado") is None
    assert len(llm.chamadas) == 2, "são duas tentativas, nem mais nem menos"


def test_a_chamada_tem_teto_de_tokens_e_temperatura_baixa():
    llm = RespostasFixas(resposta())
    classificar("O botão de salvar dá erro", llm, "simulado")
    parametros = llm.chamadas[0]
    assert 0 < parametros.get("max_tokens", 0) <= 500, "ponha um max_tokens de até 500"
    assert parametros.get("temperature", 1) <= 0.3, "para classificar, use temperatura baixa"
    assert "timeout" in parametros


def _rota(llm):
    app.dependency_overrides[cliente_llm] = lambda: llm
    app.dependency_overrides[modelo_llm] = lambda: "simulado"
    try:
        return TestClient(app).post("/chamados/classificar", json={"texto": "O botão dá erro"})
    finally:
        app.dependency_overrides.clear()


def test_rota_devolve_a_classificacao():
    r = _rota(RespostasFixas(resposta()))
    assert r.status_code == 200
    assert r.json()["categoria"] == "bug"


def test_rota_manda_para_revisao_humana():
    r = _rota(RespostasFixas("não sei"))
    assert r.json() == {"revisao_humana": True}
