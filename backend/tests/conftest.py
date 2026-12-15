"""Fixtures compartilhadas: banco SQLite em memória e cliente da API com login de teste."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx
import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import Verificador, verificador
from app.banco.modelos import Base
from app.banco.sessao import sessao as sessao_dep
from app.github import GitHub, github
from app.main import criar_app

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


# ---------- API com login de teste ----------

SEGREDO_TESTE = "segredo-so-para-testes-com-32-bytes!"


def token(sub: str = "u-ana", github: str = "ana", **extra) -> str:
    claims = {
        "sub": sub,
        "aud": "authenticated",
        "exp": datetime.now(UTC) + timedelta(hours=1),
        "user_metadata": {"user_name": github, "full_name": github.title()},
        **extra,
    }
    return jwt.encode(claims, SEGREDO_TESTE, algorithm="HS256")


def cabecalho(sub: str = "u-ana", github: str = "ana") -> dict[str, str]:
    return {"Authorization": f"Bearer {token(sub, github)}"}


@pytest.fixture
def cliente(fabrica) -> Iterator[TestClient]:
    app = criar_app()

    def _sessao():
        with fabrica() as s:
            yield s

    app.dependency_overrides[sessao_dep] = _sessao
    app.dependency_overrides[verificador] = lambda: Verificador(SEGREDO_TESTE, "http://supabase.invalido")
    # Nenhum teste fala com o GitHub de verdade: quem precisa troca por um GitHub simulado.
    sem_rede = httpx.MockTransport(lambda _req: httpx.Response(500))
    app.dependency_overrides[github] = lambda: GitHub(None, httpx.Client(transport=sem_rede))
    with TestClient(app) as c:
        yield c
