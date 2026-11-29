from collections.abc import Iterator

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from ..servicos.frete import FreteIndisponivel, calcular_frete

router = APIRouter()


def cliente_http() -> Iterator[httpx.Client]:
    with httpx.Client() as c:
        yield c


@router.get("/frete")
def frete(cep: str, cliente: httpx.Client = Depends(cliente_http)) -> dict[str, float]:
    try:
        return {"valor": calcular_frete(cep, cliente)}
    except FreteIndisponivel as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "o cálculo do frete está fora do ar agora"
        ) from e
