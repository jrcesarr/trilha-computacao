"""D3: os testes de calcular_desconto. Leia as regras em app/desconto.py."""

from app.desconto import calcular_desconto


def test_sem_cupom_o_preco_nao_muda():
    assert calcular_desconto(100) == 100


# Escreva aqui os outros testes, um por regra.
# Para conferir um erro, use:
#
#     with pytest.raises(ValueError):
#         calcular_desconto(...)
