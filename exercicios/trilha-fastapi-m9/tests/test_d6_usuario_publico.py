"""D6: o modelo de saída que deixa a senha_hash (e o is_admin) fora da resposta."""


def test_senha_hash_nunca_sai(cliente):
    for id in (1, 2):
        corpo = cliente.get(f"/usuarios/{id}").json()
        assert "senha_hash" not in corpo, "A resposta ainda tem a senha_hash."


def test_campos_publicos_continuam(cliente):
    corpo = cliente.get("/usuarios/1").json()
    assert corpo == {"id": 1, "nome": "Ana Souza", "email": "ana@exemplo.com"}, (
        f"Esperava só id, nome e email, e veio {corpo}."
    )


def test_o_modelo_aparece_no_docs(cliente):
    esquema = cliente.get("/openapi.json").json()
    assert "UsuarioPublico" in esquema["components"]["schemas"], (
        "Use o UsuarioPublico como response_model, para o /docs mostrar o formato da resposta."
    )


def test_404_continua(cliente):
    assert cliente.get("/usuarios/999").status_code == 404
