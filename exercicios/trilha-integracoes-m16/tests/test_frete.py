"""D5: a chamada à API de frete tem timeout, tenta de novo no 429 e no 500, e falha com educação."""

import httpx
import pytest
from app.routers.frete import cliente_http
from app.servicos.frete import FreteIndisponivel, calcular_frete

from app.main import app


class ApiFalsa:
    """Responde, em ordem, as respostas dadas, e guarda os pedidos que recebeu."""

    def __init__(self, *respostas):
        self.respostas = list(respostas)
        self.pedidos: list[httpx.Request] = []

    def __call__(self, pedido: httpx.Request) -> httpx.Response:
        self.pedidos.append(pedido)
        r = self.respostas.pop(0) if len(self.respostas) > 1 else self.respostas[0]
        if isinstance(r, Exception):
            raise r
        return r

    def cliente(self) -> httpx.Client:
        # Sem timeout no cliente: o teste confere o que a sua chamada pede.
        return httpx.Client(transport=httpx.MockTransport(self), timeout=None)


def ok(valor: float = 19.9) -> httpx.Response:
    return httpx.Response(200, json={"valor": valor})


@pytest.fixture(autouse=True)
def sem_esperar(monkeypatch):
    """Troca o time.sleep por um que só anota quanto esperaria, para os testes não demorarem."""
    esperas: list[float] = []
    monkeypatch.setattr("time.sleep", esperas.append)
    return esperas


def test_calcula_o_frete_com_a_chave_no_cabecalho():
    api = ApiFalsa(ok(19.9))
    assert calcular_frete("12228-900", api.cliente()) == 19.9
    pedido = api.pedidos[0]
    assert pedido.headers["Authorization"] == "Bearer chave-de-teste"
    assert pedido.url.params["cep"] == "12228-900"


def test_tem_timeout():
    api = ApiFalsa(ok())
    calcular_frete("12228-900", api.cliente())
    timeout = api.pedidos[0].extensions["timeout"]
    assert all(t is not None for t in timeout.values()), "sem timeout, a chamada espera para sempre"
    assert max(timeout.values()) <= 10, "um timeout acima de 10 s deixa quem está comprando esperando demais"


def test_timeout_vira_frete_indisponivel():
    api = ApiFalsa(httpx.ReadTimeout("a API não respondeu"))
    with pytest.raises(FreteIndisponivel):
        calcular_frete("12228-900", api.cliente())


def test_tenta_de_novo_no_500():
    api = ApiFalsa(httpx.Response(500), ok(25.0))
    assert calcular_frete("12228-900", api.cliente()) == 25.0
    assert len(api.pedidos) == 2


def test_500_sempre_vira_frete_indisponivel():
    api = ApiFalsa(httpx.Response(500))
    with pytest.raises(FreteIndisponivel):
        calcular_frete("12228-900", api.cliente())
    assert len(api.pedidos) == 3, f"foram {len(api.pedidos)} tentativas, e o certo é parar na terceira"


def test_429_espera_o_retry_after_e_tenta_de_novo(sem_esperar):
    api = ApiFalsa(httpx.Response(429, headers={"Retry-After": "2"}), ok(30.0))
    assert calcular_frete("12228-900", api.cliente()) == 30.0
    assert sem_esperar == [2], "no 429, espere o tempo que o Retry-After pede antes de tentar de novo"


def test_429_sempre_vira_frete_indisponivel():
    api = ApiFalsa(httpx.Response(429, headers={"Retry-After": "1"}))
    with pytest.raises(FreteIndisponivel):
        calcular_frete("12228-900", api.cliente())
    assert len(api.pedidos) == 3


def test_resposta_sem_o_valor_vira_frete_indisponivel():
    api = ApiFalsa(httpx.Response(200, json={"erro": "formato novo"}))
    with pytest.raises(FreteIndisponivel):
        calcular_frete("12228-900", api.cliente())


def test_rota_responde_503_quando_o_frete_esta_fora(cliente):
    api = ApiFalsa(httpx.Response(500))
    app.dependency_overrides[cliente_http] = api.cliente
    try:
        r = cliente.get("/frete", params={"cep": "12228-900"})
    finally:
        app.dependency_overrides.clear()
    assert r.status_code == 503
