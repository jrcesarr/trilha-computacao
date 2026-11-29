"""Gera um token de teste para usar no /docs (botão Authorize) ou no curl.

    uv run python gerar_token.py ana
    uv run python gerar_token.py bia
"""

import sys
import time

import jwt

from app.auth import AUDIENCIA, SEGREDO


def gerar_token(usuario_id: str, minutos: int = 60) -> str:
    agora = int(time.time())
    dados = {
        "sub": usuario_id,
        "email": f"{usuario_id}@exemplo.com",
        "aud": AUDIENCIA,
        "iat": agora,
        "exp": agora + minutos * 60,
    }
    return jwt.encode(dados, SEGREDO, algorithm="HS256")


if __name__ == "__main__":
    print(gerar_token(sys.argv[1] if len(sys.argv) > 1 else "ana"))
