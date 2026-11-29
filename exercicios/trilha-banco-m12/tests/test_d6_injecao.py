"""D6: a busca por nome não pode aceitar injeção de SQL."""


def _nomes(r):
    assert r.status_code == 200, f"Esperava 200, e veio {r.status_code}: {r.text}"
    return [i["nome"] for i in r.json()]


def test_a_busca_funciona(cliente):
    assert _nomes(cliente.get("/itens/busca", params={"nome": "Caneta"})) == ["Caneta"]


def test_nome_que_nao_existe_nao_acha_nada(cliente):
    assert _nomes(cliente.get("/itens/busca", params={"nome": "Lápis"})) == []


def test_injecao_nao_devolve_todos_os_itens(cliente):
    ataque = "x' OR '1'='1"
    assert _nomes(cliente.get("/itens/busca", params={"nome": ataque})) == [], (
        "Com o nome x' OR '1'='1, a busca devolveu itens: o texto do usuário virou parte do SQL."
    )


def test_aspas_no_nome_nao_quebram_a_busca(cliente):
    r = cliente.get("/itens/busca", params={"nome": "Caneta d'água"})
    assert r.status_code == 200, "Um nome com aspas deu erro: o texto do usuário está sendo montado no SQL."
    assert r.json() == []


def test_injecao_nao_apaga_a_tabela(cliente):
    cliente.get("/itens/busca", params={"nome": "x'; DELETE FROM itens; --"})
    assert len(cliente.get("/itens").json()) == 3, "Um ataque pela busca apagou itens."
