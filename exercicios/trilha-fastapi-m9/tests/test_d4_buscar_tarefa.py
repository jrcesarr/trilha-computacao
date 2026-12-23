"""D4: GET /tarefas/{id}, com 404 quando não existe."""


def test_busca_a_tarefa_certa(cliente):
    cliente.post("/tarefas", json={"titulo": "Primeira"})
    criada = cliente.post("/tarefas", json={"titulo": "Segunda"}).json()
    r = cliente.get(f"/tarefas/{criada['id']}")
    assert r.status_code == 200, f"Esperava 200, e veio {r.status_code}: {r.text}"
    assert r.json() == criada


def test_tarefa_que_nao_existe_da_404(cliente):
    r = cliente.get("/tarefas/999")
    assert r.status_code == 404, f"Para uma tarefa que não existe, esperava 404, e veio {r.status_code}."
    assert "detail" in r.json(), "Use HTTPException, que devolve o erro em {'detail': ...}."


def test_id_que_nao_e_numero_da_422(cliente):
    r = cliente.get("/tarefas/abc")
    assert r.status_code == 422, "O id precisa ser int no parâmetro da função, e o FastAPI devolve 422 sozinho."
