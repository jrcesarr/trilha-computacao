import pytest
from fastapi.testclient import TestClient

from app.main import app, avisos

cliente = TestClient(app)


@pytest.fixture(autouse=True)
def mural_vazio():
    avisos.clear()


def test_cria_e_lista():
    r = cliente.post("/avisos", json={"titulo": "Reunião", "texto": "Quinta, 19h"})
    assert r.status_code == 201
    assert cliente.get("/avisos").json() == [r.json()]


def test_titulo_curto_demais():
    r = cliente.post("/avisos", json={"titulo": "Oi", "texto": ""})
    assert r.status_code == 422


def test_ver_aviso_que_nao_existe():
    assert cliente.get("/avisos/42").status_code == 404


def test_apagar():
    criado = cliente.post("/avisos", json={"titulo": "Reunião", "texto": ""}).json()
    assert cliente.delete(f"/avisos/{criado['id']}").status_code == 204
    assert cliente.get(f"/avisos/{criado['id']}").status_code == 404
