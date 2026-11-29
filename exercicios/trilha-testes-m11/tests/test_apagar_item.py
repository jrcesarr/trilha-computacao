"""D4: os testes do DELETE /itens/{id}. Leia a rota em app/routers/itens.py."""

from tests.conftest import cabecalho


def criar_item(cliente, dono: str) -> int:
    """Cria um item do usuário e devolve o id."""
    r = cliente.post("/itens", json={"nome": "Caneta", "preco": 2.5}, headers=cabecalho(dono))
    return r.json()["id"]


def test_item_que_nao_existe_da_404(cliente):
    r = cliente.delete("/itens/999", headers=cabecalho("ana"))
    assert r.status_code == 404


# Escreva aqui os testes do 401, do 403 e do 204.
