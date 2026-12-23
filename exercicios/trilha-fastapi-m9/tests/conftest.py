import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import tarefas


@pytest.fixture
def cliente():
    tarefas.limpar()
    with TestClient(app) as c:
        yield c
