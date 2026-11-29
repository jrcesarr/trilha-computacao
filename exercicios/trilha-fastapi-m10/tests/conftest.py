import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import itens
from gerar_token import gerar_token


@pytest.fixture
def cliente():
    itens.limpar()
    with TestClient(app) as c:
        yield c


def cabecalho(usuario_id: str, minutos: int = 60) -> dict[str, str]:
    return {"Authorization": f"Bearer {gerar_token(usuario_id, minutos)}"}
