"""Testes do login: verificação do JWT e criação do perfil."""

from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.auth import exigir_papel
from app.banco.modelos import Perfil

from .conftest import cabecalho, token


def test_sem_token_da_401(cliente):
    r = cliente.get("/eu")
    assert r.status_code == 401
    assert r.headers["www-authenticate"] == "Bearer"


@pytest.mark.parametrize(
    "token_ruim",
    [
        "nao-e-um-jwt",
        jwt.encode({"sub": "x", "aud": "authenticated"}, "outro-segredo-qualquer-com-32-bytes", "HS256"),
        token(exp=datetime.now(UTC) - timedelta(minutes=1)),
        token(aud="anon"),
    ],
    ids=["lixo", "assinatura-errada", "expirado", "audiencia-errada"],
)
def test_token_invalido_da_401(cliente, token_ruim):
    assert cliente.get("/eu", headers={"Authorization": f"Bearer {token_ruim}"}).status_code == 401


def test_primeira_visita_cria_perfil_de_bixo(cliente, sessao):
    r = cliente.get("/eu", headers=cabecalho("u-ana", "ana"))
    assert r.status_code == 200
    assert r.json() == {"id": "u-ana", "nome": "Ana", "github": "ana", "papel": "bixo"}
    assert sessao.get(Perfil, "u-ana").papel == "bixo"

    # Segunda visita reaproveita o perfil.
    assert cliente.get("/eu", headers=cabecalho("u-ana", "ana")).json()["id"] == "u-ana"


def test_exigir_papel(cliente, sessao):
    cliente.get("/eu", headers=cabecalho("u-tl", "tl"))
    sessao.get(Perfil, "u-tl").papel = "tl"
    sessao.commit()

    app: FastAPI = cliente.app
    app.get("/so-tl", dependencies=[Depends(exigir_papel("tl"))])(lambda: {"ok": True})
    c = TestClient(app)
    assert c.get("/so-tl", headers=cabecalho("u-tl", "tl")).status_code == 200
    assert c.get("/so-tl", headers=cabecalho("u-bixo", "bixo")).status_code == 403
