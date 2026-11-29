import os

# Antes de importar o app: banco em memória e segredos de teste.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["WEBHOOK_SEGREDO"] = "segredo-de-teste"
os.environ["FRETE_URL"] = "https://frete.teste"
os.environ["FRETE_CHAVE"] = "chave-de-teste"

import pytest  # noqa: E402
from app.db import Base, SessionLocal, engine  # noqa: E402
from app.modelos import Pedido  # noqa: E402
from app.servicos import email  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture
def cliente():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    email.enviados.clear()
    with SessionLocal() as s:
        s.add(Pedido(id=1, email="ana@exemplo.com"))
        s.commit()
    return TestClient(app)


def status_do_pedido(pedido_id: int) -> str:
    with SessionLocal() as s:
        return s.get(Pedido, pedido_id).status
