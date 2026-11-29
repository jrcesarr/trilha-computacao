import pytest
from app.db import Base, SessionLocal, engine
from app.modelos import Usuario
from app.semente import semear
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.main import app

CODIGOS_DE_TESTE = {
    f: "TEST-CODE" for f in ("idor", "injecao_sql", "xss", "segredo_no_codigo", "dependencia", "forca_bruta")
}


@pytest.fixture
def cliente():
    """Um app limpo, com `voce` (id 1, pedidos 1 e 3) e `bia` (id 2, pedido 2)."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as s:
        semear(s, CODIGOS_DE_TESTE)
        s.commit()
    # Sem o `with`: o app não sobe pelo ciclo de vida, que buscaria os códigos na API.
    return TestClient(app)


def entrar(cliente: TestClient, login: str) -> dict[str, str]:
    """Faz login e devolve o header para mandar nas requisições seguintes."""
    with SessionLocal() as s:
        pin = s.scalar(select(Usuario.pin).where(Usuario.login == login))
    token = cliente.post("/login", json={"login": login, "pin": pin}).json()["token"]
    return {"Authorization": f"Bearer {token}"}
