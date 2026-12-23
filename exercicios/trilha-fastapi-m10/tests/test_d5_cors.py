"""D5: o CORS libera o front do Vite (http://localhost:5173), e só ele."""

FRONT = "http://localhost:5173"


def _preflight(cliente, origem: str, metodo: str = "POST"):
    return cliente.options(
        "/itens",
        headers={
            "Origin": origem,
            "Access-Control-Request-Method": metodo,
            "Access-Control-Request-Headers": "authorization, content-type",
        },
    )


def test_o_front_pode_ler_a_resposta(cliente):
    r = cliente.get("/itens", headers={"Origin": FRONT})
    assert r.headers.get("access-control-allow-origin") == FRONT, (
        "A resposta para o front precisa do header Access-Control-Allow-Origin: http://localhost:5173."
    )


def test_preflight_do_front_passa(cliente):
    r = _preflight(cliente, FRONT)
    assert r.status_code == 200, f"O preflight (OPTIONS) do front devia dar 200, e deu {r.status_code}."
    assert r.headers.get("access-control-allow-origin") == FRONT


def test_o_front_pode_mandar_o_token(cliente):
    r = _preflight(cliente, FRONT, "DELETE")
    permitidos = r.headers.get("access-control-allow-headers", "").lower()
    assert "authorization" in permitidos, "O front manda o header Authorization: ele precisa estar liberado."
    metodos = r.headers.get("access-control-allow-methods", "")
    assert "DELETE" in metodos, "O front precisa poder chamar o DELETE."


def test_outro_site_nao_e_liberado(cliente):
    for origem in ("https://site-malicioso.com", "http://localhost:3000", "http://localhost:5174"):
        r = cliente.get("/itens", headers={"Origin": origem})
        assert "access-control-allow-origin" not in r.headers, (
            f"A origem {origem} não devia ser liberada. Liste só as origens reais, sem '*'."
        )
        assert _preflight(cliente, origem).status_code == 400, f"O preflight de {origem} devia ser recusado."
