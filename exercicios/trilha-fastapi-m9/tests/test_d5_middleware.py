"""D5: um middleware que adiciona X-Tempo-Resposta em toda resposta."""


def test_header_em_toda_rota(cliente):
    for rota in ("/saude", "/tarefas", "/usuarios/1"):
        r = cliente.get(rota)
        assert "x-tempo-resposta" in r.headers, f"A resposta de {rota} veio sem o header X-Tempo-Resposta."


def test_header_ate_no_404(cliente):
    r = cliente.get("/rota-que-nao-existe")
    assert r.status_code == 404
    assert "x-tempo-resposta" in r.headers, "O middleware roda em toda resposta, até nas de erro."


def test_o_valor_e_um_numero_em_milissegundos(cliente):
    valor = cliente.get("/saude").headers.get("x-tempo-resposta", "")
    try:
        ms = float(valor.removesuffix("ms"))
    except ValueError:
        raise AssertionError(f"Esperava um número de milissegundos, como 1.23 ou 1.23ms, e veio {valor!r}.")
    assert 0 <= ms < 5000
