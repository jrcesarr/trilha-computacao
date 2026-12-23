"""D5: a regra "A não vê nem altera o pedido de B", testada em todas as rotas com dono.

Escreva os testes aqui. O CI roda este arquivo no seu código (precisa passar) e em versões
de app/routers/pedidos.py com bug (precisa falhar em cada uma).

    uv run python scripts/mutacao.py app/routers/pedidos.py tests/test_dono.py mutantes/d5
"""

from .conftest import entrar


def test_voce_ve_o_seu_pedido(cliente):
    resposta = cliente.get("/pedidos/1", headers=entrar(cliente, "voce"))
    assert resposta.status_code == 200
    assert resposta.json()["descricao"] == "Caneca da Comp"


# O pedido 2 é da Bia. Escreva os testes de que `voce` não consegue vê-lo, editá-lo nem
# cancelá-lo, e de que a lista de `voce` só tem os pedidos dele.
