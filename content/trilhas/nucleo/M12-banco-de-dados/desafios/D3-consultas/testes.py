# O banco de exemplo: cada consulta sua roda num banco novo, criado com isto.
banco("""
CREATE TABLE clientes (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, cidade TEXT NOT NULL
);
CREATE TABLE produtos (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL,
  categoria TEXT NOT NULL, preco NUMERIC NOT NULL
);
CREATE TABLE pedidos (
  id INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  criado_em TEXT NOT NULL
);
CREATE TABLE itens_pedido (
  pedido_id INTEGER REFERENCES pedidos(id),
  produto_id INTEGER REFERENCES produtos(id),
  quantidade INTEGER NOT NULL,
  PRIMARY KEY (pedido_id, produto_id)
);
INSERT INTO clientes VALUES
  (1, 'Ana', 'São José dos Campos'), (2, 'Bia', 'São Paulo'),
  (3, 'Caio', 'São José dos Campos'), (4, 'Duda', 'Rio de Janeiro');
INSERT INTO produtos VALUES
  (1, 'Caneta', 'papelaria', 2.50), (2, 'Caderno', 'papelaria', 24.90),
  (3, 'Mochila', 'bolsas', 149.00), (4, 'Estojo', 'bolsas', 35.00),
  (5, 'Calculadora', 'eletronicos', 89.90), (6, 'Fone', 'eletronicos', 120.00);
INSERT INTO pedidos VALUES
  (1, 1, '2026-03-02'), (2, 2, '2026-03-05'),
  (3, 1, '2026-03-10'), (4, 3, '2026-03-11');
INSERT INTO itens_pedido VALUES
  (1, 1, 10), (1, 2, 2), (2, 3, 1), (2, 1, 3),
  (3, 5, 1), (4, 2, 1), (4, 4, 1);
""")


def _iguais(linhas, esperado):
    if len(linhas) != len(esperado) or any(len(l) != len(e) for l, e in zip(linhas, esperado)):
        return False
    for l, e in zip(linhas, esperado):
        for v, ve in zip(l, e):
            if isinstance(ve, float):
                if not isinstance(v, (int, float)) or not perto(v, ve):
                    return False
            elif v != ve:
                return False
    return True


@teste("1. Papelaria, do mais barato para o mais caro")
def _():
    r = resultado(1)
    assert _iguais(r, [("Caneta", 2.5), ("Caderno", 24.9)]), (
        f"Esperava as linhas (Caneta, 2.5) e (Caderno, 24.9), nessa ordem, e veio {r}."
    )


@teste("2. Clientes de São José dos Campos")
def _():
    r = resultado(2)
    assert r == [("Ana",), ("Caio",)], f"Esperava Ana e Caio, nessa ordem e só o nome, e veio {r}."


@teste("3. Cada pedido com o nome do cliente")
def _():
    r = resultado(3)
    esperado = [(1, "Ana"), (2, "Bia"), (3, "Ana"), (4, "Caio")]
    assert r == esperado, f"Esperava {esperado}, e veio {r}. Lembre do JOIN pela chave cliente_id."


@teste("4. Pedidos por cliente")
def _():
    r = resultado(4)
    esperado = [("Ana", 2), ("Bia", 1), ("Caio", 1)]
    assert r == esperado, f"Esperava {esperado}, e veio {r}."


@teste("5. Total de cada pedido")
def _():
    r = resultado(5)
    esperado = [(1, 74.8), (2, 156.5), (3, 89.9), (4, 59.9)]
    assert _iguais(r, esperado), f"Esperava {esperado}, e veio {r}."
