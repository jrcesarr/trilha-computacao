import hmac
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, status

from .. import codigos, config

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/relatorio")
def relatorio(x_chave_admin: Annotated[str, Header()] = "") -> dict[str, str | int]:
    # Sem chave configurada, ninguém entra: comparar "" com "" daria certo.
    if not config.ADMIN_API_KEY or not hmac.compare_digest(x_chave_admin, config.ADMIN_API_KEY):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="só para administradores")
    return {
        "pedidos_no_mes": 3,
        "faturamento_centavos": 17400,
        "codigo_do_d3": codigos.codigos["segredo_no_codigo"],
    }
