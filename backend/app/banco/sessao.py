"""Conexão com o banco. Cada requisição abre uma sessão e fecha no fim."""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from ..config import config

engine = create_engine(config().database_url, pool_pre_ping=True)
FabricaSessao = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def sessao() -> Iterator[Session]:
    with FabricaSessao() as s:
        yield s
