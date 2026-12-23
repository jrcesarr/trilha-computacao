from typing import Any

from fastapi import Depends, FastAPI
from pydantic import BaseModel, Field

from .classificacao import classificar
from .llm import cliente_llm, modelo_llm

app = FastAPI(title="Suporte do M17")


class Chamado(BaseModel):
    texto: str = Field(min_length=1, max_length=4000)


@app.post("/chamados/classificar")
def classificar_chamado(
    chamado: Chamado,
    cliente: Any = Depends(cliente_llm),
    modelo: str = Depends(modelo_llm),
) -> Any:
    resultado = classificar(chamado.texto, cliente, modelo)
    if resultado is None:
        return {"revisao_humana": True}
    return resultado
