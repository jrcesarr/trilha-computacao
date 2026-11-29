"""O banco: SQLite, para o exercício rodar sem instalar nada. No projeto, é o Postgres do M12."""

import os
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool


class Base(DeclarativeBase):
    pass


def criar_engine(url: str):
    if url == "sqlite://":
        # Banco em memória, um só para todas as conexões (os testes usam assim).
        return create_engine(url, connect_args={"check_same_thread": False}, poolclass=StaticPool)
    return create_engine(url, connect_args={"check_same_thread": False})


engine = criar_engine(os.environ.get("DATABASE_URL", "sqlite:///dados.db"))
SessionLocal = sessionmaker(engine)


def sessao() -> Iterator[Session]:
    with SessionLocal() as s:
        yield s
