"""A conexão com o banco. O endereço vem da variável DATABASE_URL.

Sem ela, usa um arquivo SQLite local (catalogo.db). No Compose, aponta para o serviço db.
No CI, e no projeto de verdade, é um Postgres: postgresql+psycopg://usuario:senha@host:5432/banco
"""

import os
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

URL_DO_BANCO = os.environ.get("DATABASE_URL", "sqlite:///./catalogo.db")

engine = create_engine(URL_DO_BANCO)
SessaoLocal = sessionmaker(engine)


class Base(DeclarativeBase):
    pass


def sessao() -> Iterator[Session]:
    """Uma sessão por requisição, fechada no fim. Use com Depends(sessao)."""
    with SessaoLocal() as s:
        yield s
