# Uma função parecida: quantas unidades há no carrinho.

def unidades(itens: list[dict]) -> int:
    total = 0
    for item in itens:
        total += item["quantidade"]
    return total


# A mesma coisa, em uma linha:
def unidades_curta(itens: list[dict]) -> int:
    return sum(item["quantidade"] for item in itens)
