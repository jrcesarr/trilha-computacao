# Roda depois do seu código. O decorador teste() e perto() vêm do site.
from desafio import total_do_carrinho

CARRINHO = [
    {"nome": "Caneta", "preco": 2.5, "quantidade": 4},
    {"nome": "Caderno", "preco": 12.0, "quantidade": 2},
]


@teste("Soma preço vezes quantidade")
def _():
    total = total_do_carrinho(CARRINHO)
    assert perto(total, 34.0), f"Para 4 canetas de 2,50 e 2 cadernos de 12,00, esperava 34.0, e deu {total!r}."


@teste("Um item só")
def _():
    total = total_do_carrinho([{"nome": "Mochila", "preco": 80.0, "quantidade": 1}])
    assert perto(total, 80.0), f"Para uma mochila de 80,00, deu {total!r}."


@teste("Carrinho vazio dá 0")
def _():
    total = total_do_carrinho([])
    assert total == 0, f"Para o carrinho vazio, deu {total!r}."


@teste("Não altera a lista recebida")
def _():
    itens = [dict(i) for i in CARRINHO]
    total_do_carrinho(itens)
    assert itens == CARRINHO, "A função mudou os itens que recebeu. Ela só precisa ler."
