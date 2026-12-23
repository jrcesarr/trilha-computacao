# Roda depois do seu código. O decorador teste() vem do site.
from desafio import agrupar_por_categoria

ITENS = [
    {"nome": "Caneta", "categoria": "papelaria"},
    {"nome": "Café", "categoria": "cozinha"},
    {"nome": "Caderno", "categoria": "papelaria"},
    {"nome": "Caneca", "categoria": "cozinha"},
    {"nome": "Mochila", "categoria": "bolsas"},
]


@teste("Devolve um dicionário")
def _():
    r = agrupar_por_categoria(ITENS)
    assert isinstance(r, dict), f"Esperava um dicionário, e veio {type(r).__name__}."


@teste("Agrupa os nomes de cada categoria")
def _():
    r = agrupar_por_categoria(ITENS)
    esperado = {"papelaria": ["Caneta", "Caderno"], "cozinha": ["Café", "Caneca"], "bolsas": ["Mochila"]}
    assert r == esperado, f"Esperava {esperado!r}, e veio {r!r}."


@teste("Lista vazia dá um dicionário vazio")
def _():
    r = agrupar_por_categoria([])
    assert r == {}, f"Para a lista vazia, veio {r!r}."


@teste("Cada chamada começa do zero")
def _():
    agrupar_por_categoria([{"nome": "Caneta", "categoria": "papelaria"}])
    r = agrupar_por_categoria([{"nome": "Café", "categoria": "cozinha"}])
    assert r == {"cozinha": ["Café"]}, f"A segunda chamada veio com {r!r}: sobrou algo da primeira?"
