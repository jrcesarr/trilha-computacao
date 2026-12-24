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
    perfil = r.json()
    assert perfil.pop("criado_em")
    assert perfil == {"id": "u-ana", "nome": "Ana", "github": "ana", "papel": "bixo"}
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


# ---------- chaves assimétricas (JWKS) ----------


def _token_es256(chave_privada, **extra) -> str:
    claims = {"sub": "u-es", "aud": "authenticated", "exp": datetime.now(UTC) + timedelta(hours=1), **extra}
    return jwt.encode(claims, chave_privada, algorithm="ES256", headers={"kid": "k1"})


def test_aceita_es256_pelo_jwks(monkeypatch):
    from cryptography.hazmat.primitives.asymmetric import ec

    from app.auth import Verificador

    privada = ec.generate_private_key(ec.SECP256R1())
    ver = Verificador(None, "http://supabase.invalido")
    monkeypatch.setattr(
        ver._jwks, "get_signing_key_from_jwt", lambda _t: jwt.PyJWK.from_dict(_jwk_publica(privada))
    )
    assert ver.claims(_token_es256(privada))["sub"] == "u-es"

    outra = ec.generate_private_key(ec.SECP256R1())
    with pytest.raises(jwt.InvalidSignatureError):
        ver.claims(_token_es256(outra))


def _jwk_publica(privada) -> dict:
    import json

    from jwt.algorithms import ECAlgorithm

    return {**json.loads(ECAlgorithm.to_jwk(privada.public_key())), "kid": "k1", "alg": "ES256"}


def test_hs256_sem_segredo_e_recusado():
    from app.auth import Verificador

    with pytest.raises(jwt.InvalidTokenError, match="SUPABASE_JWT_SECRET"):
        Verificador("", "http://supabase.invalido").claims(token())


def test_alg_none_e_recusado():
    from app.auth import Verificador

    sem_assinatura = jwt.encode({"sub": "x", "aud": "authenticated"}, None, algorithm="none")
    with pytest.raises(jwt.InvalidTokenError):
        Verificador("qualquer-segredo-com-32-bytes-ou-mais!", "http://x").claims(sem_assinatura)
