"""Login: o front entra com GitHub pelo Supabase Auth e manda o JWT em `Authorization: Bearer`.

A API confere a assinatura do JWT e cria o perfil na primeira visita, com papel `bixo`.
Quem vira monitor ou TL é decidido pelo comando `definir-papel`.

Projetos Supabase antigos assinam com HS256 e um segredo compartilhado; os novos usam
chaves assimétricas publicadas em JWKS. O `Verificador` aceita os dois.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Annotated, Any

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .banco.modelos import Perfil
from .banco.sessao import sessao
from .config import config

PAPEIS = ("bixo", "monitor", "gerente", "diretor", "tl")
# Gerentes e diretor acompanham a turma no painel, mas só o TL libera, agenda ou fecha módulos.
PAPEIS_DO_PAINEL = ("tl", "diretor", "gerente")
# Quem pode abrir um módulo antes de ele ser liberado, para revisar antes da turma.
PAPEIS_QUE_VEEM_FECHADO = ("monitor", "gerente", "diretor", "tl")
AUDIENCIA = "authenticated"


class Verificador:
    """Confere o JWT pelo algoritmo que vem no cabeçalho do próprio token.

    - HS256 (projetos antigos): segredo compartilhado, `SUPABASE_JWT_SECRET`.
    - ES256 ou RS256 (projetos novos e `supabase start` recente): chaves públicas do JWKS.
    Assim a API funciona com qualquer um dos dois, sem depender de configurar o campo certo.
    """

    def __init__(self, segredo: str | None, supabase_url: str):
        self.segredo = segredo or None
        self._jwks = jwt.PyJWKClient(f"{supabase_url}/auth/v1/.well-known/jwks.json", cache_keys=True)

    def claims(self, token: str) -> dict[str, Any]:
        algoritmo = jwt.get_unverified_header(token).get("alg")
        if algoritmo == "HS256":
            if not self.segredo:
                raise jwt.InvalidTokenError("token HS256, mas SUPABASE_JWT_SECRET não está configurado")
            return jwt.decode(token, self.segredo, algorithms=["HS256"], audience=AUDIENCIA)
        if algoritmo in ("ES256", "RS256"):
            chave = self._jwks.get_signing_key_from_jwt(token)
            return jwt.decode(token, chave, algorithms=[algoritmo], audience=AUDIENCIA)
        raise jwt.InvalidTokenError(f"algoritmo não aceito: {algoritmo}")


@lru_cache
def verificador() -> Verificador:
    c = config()
    return Verificador(c.supabase_jwt_secret, c.supabase_url)


_bearer = HTTPBearer(auto_error=False)


def _nao_autenticado(motivo: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail=motivo, headers={"WWW-Authenticate": "Bearer"})


def usuario_atual(
    credenciais: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    db: Annotated[Session, Depends(sessao)],
    ver: Annotated[Verificador, Depends(verificador)],
) -> Perfil:
    if credenciais is None:
        raise _nao_autenticado("faça login")
    try:
        claims = ver.claims(credenciais.credentials)
    except jwt.PyJWTError as e:
        raise _nao_autenticado("sessão inválida ou expirada") from e

    sub = claims.get("sub")
    if not sub:
        raise _nao_autenticado("token sem usuário")
    perfil = db.get(Perfil, sub)
    if perfil is None:
        meta = claims.get("user_metadata") or {}
        github = meta.get("user_name") or meta.get("preferred_username") or ""
        nome = meta.get("full_name") or meta.get("name") or github or claims.get("email", "")
        perfil = Perfil(id=sub, nome=nome[:120], github=github[:60], papel="bixo")
        db.add(perfil)
        db.commit()
    return perfil


Usuario = Annotated[Perfil, Depends(usuario_atual)]


def exigir_papel(*papeis: str):
    def dependencia(usuario: Usuario) -> Perfil:
        if usuario.papel not in papeis:
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail="sem permissão")
        return usuario

    return dependencia


def definir_papel_cli() -> int:
    """Uso: uv run definir-papel <usuario-do-github> <bixo|monitor|gerente|diretor|tl>

    A pessoa precisa ter entrado no site pelo menos uma vez.
    """
    import sys

    from sqlalchemy import select

    from .banco.sessao import FabricaSessao

    if len(sys.argv) != 3 or sys.argv[2] not in PAPEIS:
        print(definir_papel_cli.__doc__)
        return 2
    github, papel = sys.argv[1], sys.argv[2]
    with FabricaSessao.begin() as db:
        perfil = db.scalar(select(Perfil).where(Perfil.github == github))
        if perfil is None:
            print(f"Ninguém com o GitHub {github} entrou no site ainda.")
            return 1
        perfil.papel = papel
    print(f"{github} agora é {papel}.")
    return 0
