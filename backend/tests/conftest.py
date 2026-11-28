"""Fixtures compartilhadas: banco SQLite em memória com as tabelas criadas."""

from collections.abc import Iterator
from pathlib import Path

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.banco.modelos import Base

CONTENT = Path(__file__).resolve().parents[2] / "content"


@pytest.fixture
def fabrica() -> Iterator[sessionmaker[Session]]:
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _fk(conexao, _):
        conexao.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    yield sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    engine.dispose()


@pytest.fixture
def sessao(fabrica) -> Iterator[Session]:
    with fabrica() as s:
        yield s
