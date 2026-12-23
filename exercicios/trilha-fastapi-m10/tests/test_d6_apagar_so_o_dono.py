"""D6: só quem está logado apaga, e só o dono do item."""

from tests.conftest import cabecalho


def _criar(cliente, dono: str) -> int:
    r = cliente.post("/itens", json={"nome": "Caneta", "preco": 2.5}, headers=cabecalho(dono))
    assert r.status_code == 201
    return r.json()["id"]


def test_sem_token_da_401(cliente):
    id = _criar(cliente, "ana")
    r = cliente.delete(f"/itens/{id}")
    assert r.status_code == 401, f"Sem login, esperava 401, e veio {r.status_code}."
    assert cliente.get(f"/itens/{id}").status_code == 200, "O item não podia ter sido apagado."


def test_token_invalido_da_401(cliente):
    id = _criar(cliente, "ana")
    r = cliente.delete(f"/itens/{id}", headers={"Authorization": "Bearer nao-e-um-jwt"})
    assert r.status_code == 401


def test_token_expirado_da_401(cliente):
    id = _criar(cliente, "ana")
    r = cliente.delete(f"/itens/{id}", headers=cabecalho("ana", minutos=-5))
    assert r.status_code == 401, "Token expirado não vale: esperava 401."


def test_quem_nao_e_dono_recebe_403(cliente):
    id = _criar(cliente, "ana")
    r = cliente.delete(f"/itens/{id}", headers=cabecalho("bia"))
    assert r.status_code == 403, f"A Bia está logada, mas o item é da Ana: esperava 403, e veio {r.status_code}."
    assert cliente.get(f"/itens/{id}").status_code == 200, "O item da Ana não podia ter sido apagado."


def test_o_dono_apaga(cliente):
    id = _criar(cliente, "ana")
    r = cliente.delete(f"/itens/{id}", headers=cabecalho("ana"))
    assert r.status_code == 204, f"A dona apagando o próprio item devia dar 204, e veio {r.status_code}."
    assert cliente.get(f"/itens/{id}").status_code == 404


def test_item_que_nao_existe_da_404(cliente):
    r = cliente.delete("/itens/999", headers=cabecalho("ana"))
    assert r.status_code == 404
