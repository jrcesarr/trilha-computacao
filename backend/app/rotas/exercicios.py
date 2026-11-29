"""APIs de exercício: o bixo chama de fora do site (curl, Bruno) para praticar."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response, status
from pydantic import BaseModel

from ..codigos import codigo_de
from ..config import config

router = APIRouter(prefix="/exercicios", tags=["exercícios"])


class RespostaHttp(BaseModel):
    mensagem: str
    github: str


@router.get("/http", response_model=RespostaHttp)
def exercicio_http(
    response: Response,
    github: Annotated[str, Query(min_length=1, max_length=60, pattern=r"^[A-Za-z0-9-]+$")],
):
    """M07: o código vem num header, que só aparece com `curl -i` (ou na aba Network).

    Sem login de propósito: o exercício é fazer uma requisição simples. O código depende do
    usuário do GitHub, e o site confere com o login de quem envia, então pedir o de outra pessoa
    não adianta.
    """
    segredo = config().segredo_codigos
    if not segredo:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail="exercício indisponível agora")
    response.headers["X-Codigo"] = codigo_de(segredo, "http", github)
    response.headers["Cache-Control"] = "no-store"
    return RespostaHttp(
        mensagem="Chegou! O código não está aqui no corpo: ele veio num header da resposta, o X-Codigo.",
        github=github,
    )
