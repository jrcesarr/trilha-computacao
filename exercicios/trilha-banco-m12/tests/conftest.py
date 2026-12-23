"""Cada teste começa com o banco vazio, criado pelas migrations (alembic upgrade head).

Na sua máquina, o banco dos testes é um arquivo SQLite. No CI, é um Postgres: o CI define
DATABASE_URL. Os testes apagam tudo: nunca aponte DATABASE_URL para um banco de verdade.
"""

import os
from pathlib import Path

os.environ.setdefault("DATABASE_URL", "sqlite:///./testes.db")

import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.banco import SessaoLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.modelos import Item, Usuario  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent


def config_alembic() -> Config:
    return Config(str(RAIZ / "alembic.ini"))


@pytest.fixture
def banco():
    """Banco vazio, no esquema mais novo."""
    cfg = config_alembic()
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    yield engine
    engine.dispose()


@pytest.fixture
def cliente(banco):
    """A API com dois usuários e três itens no banco."""
    with SessaoLocal() as s:
        ana = Usuario(nome="Ana", email="ana@exemplo.com")
        bia = Usuario(nome="Bia", email="bia@exemplo.com")
        s.add_all([ana, bia])
        s.flush()
        s.add_all(
            [
                Item(nome="Caneta", preco="2.50", dono_id=ana.id),
                Item(nome="Caderno", preco="24.90", dono_id=ana.id),
                Item(nome="Mochila", preco="149.00", dono_id=bia.id),
            ]
        )
        s.commit()
    with TestClient(app) as c:
        yield c
