"""D3: POST /tarefas com o modelo TarefaCriar, devolvendo 201."""


def test_cria_e_devolve_201(cliente):
    r = cliente.post("/tarefas", json={"titulo": "Estudar FastAPI"})
    assert r.status_code == 201, f"Esperava 201 Created, e veio {r.status_code}: {r.text}"
    corpo = r.json()
    assert corpo["titulo"] == "Estudar FastAPI"
    assert corpo["feita"] is False
    assert isinstance(corpo["id"], int)


def test_a_tarefa_aparece_na_lista(cliente):
    cliente.post("/tarefas", json={"titulo": "Estudar FastAPI"})
    titulos = [t["titulo"] for t in cliente.get("/tarefas").json()]
    assert titulos == ["Estudar FastAPI"]


def test_sem_titulo_da_422(cliente):
    r = cliente.post("/tarefas", json={})
    assert r.status_code == 422, f"Sem título, esperava 422, e veio {r.status_code}."


def test_titulo_vazio_da_422(cliente):
    r = cliente.post("/tarefas", json={"titulo": ""})
    assert r.status_code == 422, "Título vazio precisa dar 422. Dica: Field(min_length=1)."


def test_o_cliente_nao_escolhe_o_id_nem_o_feita(cliente):
    r = cliente.post("/tarefas", json={"titulo": "Oi", "id": 999, "feita": True})
    assert r.status_code == 201
    assert r.json()["id"] != 999, "O id é do servidor. O TarefaCriar não deve ter o campo id."
    assert r.json()["feita"] is False, "Toda tarefa nasce não feita."


def test_o_modelo_tarefa_criar_existe():
    from app.schemas.tarefa import TarefaCriar

    assert set(TarefaCriar.model_fields) == {"titulo"}
