"""APIs de exercício: o bixo chama de fora do site (curl, Bruno) para praticar."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response, status
from pydantic import BaseModel

from ..codigos import EXERCICIOS, codigo_da_falha, codigo_de
from ..config import config

router = APIRouter(prefix="/exercicios", tags=["exercícios"])


GithubDoBixo = Annotated[str, Query(min_length=1, max_length=60, pattern=r"^[A-Za-z0-9-]+$")]


class RespostaHttp(BaseModel):
    mensagem: str
    github: str


@router.get("/http", response_model=RespostaHttp)
def exercicio_http(
    response: Response,
    github: GithubDoBixo,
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


class RespostaSeguranca(BaseModel):
    codigos: dict[str, str]


@router.get("/seguranca", response_model=RespostaSeguranca)
def exercicio_seguranca(response: Response, github: GithubDoBixo):
    """M18: o app de exercício (exercicios/trilha-seguranca-m18) busca aqui, ao subir, os códigos
    que esconde atrás de cada falha.

    Quem chamar esta rota direto pega os códigos sem achar falha nenhuma. Não tem como evitar:
    o app roda na máquina do bixo, então qualquer segredo dele está ao alcance. O desafio é
    honesto como o resto da trilha, e o enunciado diz isso.
    """
    segredo = config().segredo_codigos
    if not segredo:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail="exercício indisponível agora")
    response.headers["Cache-Control"] = "no-store"
    return RespostaSeguranca(
        codigos={f: codigo_da_falha(segredo, "seguranca", f, github) for f in EXERCICIOS["seguranca"]}
    )
