"""O banco: SQLite em memória, recriado toda vez que o app sobe.

Em memória de propósito: os códigos do D3 ficam no banco, e um arquivo .db no disco seria
um jeito de pegar todos sem achar falha nenhuma.
"""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool


class Base(DeclarativeBase):
    pass


engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
SessionLocal = sessionmaker(engine)


def sessao() -> Iterator[Session]:
    with SessionLocal() as s:
        yield s
