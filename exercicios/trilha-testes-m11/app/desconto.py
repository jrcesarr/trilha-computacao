"""As regras de desconto da loja. O D3 é escrever os testes desta função."""

CUPONS = ("BIXO10", "COMP50")


def calcular_desconto(preco: float, cupom: str | None = None) -> float:
    """Devolve o preço final, com o desconto do cupom.

    - Sem cupom, o preço não muda.
    - BIXO10: 10% de desconto.
    - COMP50: R$ 50 de desconto, só em compras de R$ 200 ou mais. Abaixo disso, não dá desconto.
    - O cupom vale em maiúsculas ou minúsculas: "bixo10" é o mesmo que "BIXO10".
    - Cupom que não existe: ValueError.
    - Preço negativo: ValueError.
    - O resultado é arredondado para 2 casas.
    """
    if preco < 0:
        raise ValueError("O preço não pode ser negativo")
    if cupom is None:
        return round(preco, 2)

    cupom = cupom.upper()
    if cupom not in CUPONS:
        raise ValueError(f"Cupom inválido: {cupom}")
    if cupom == "BIXO10":
        return round(preco * 0.9, 2)
    if preco >= 200:
        return round(preco - 50, 2)
    return round(preco, 2)
