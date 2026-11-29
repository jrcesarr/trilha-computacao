"""O mural de avisos: uma API pequena, com os dados em memória."""

from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field

app = FastAPI(title="Mural de avisos")


class AvisoNovo(BaseModel):
    titulo: str = Field(min_length=3, max_length=80)
    texto: str = Field(max_length=1000)


class Aviso(AvisoNovo):
    id: int


avisos: dict[int, Aviso] = {}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/avisos")
def listar() -> list[Aviso]:
    return list(avisos.values())


@app.post("/avisos", status_code=status.HTTP_201_CREATED)
def criar(novo: AvisoNovo) -> Aviso:
    aviso = Aviso(id=max(avisos, default=0) + 1, **novo.model_dump())
    avisos[aviso.id] = aviso
    return aviso


@app.get("/avisos/{aviso_id}")
def ver(aviso_id: int) -> Aviso:
    if aviso_id not in avisos:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "aviso não encontrado")
    return avisos[aviso_id]


@app.delete("/avisos/{aviso_id}", status_code=status.HTTP_204_NO_CONTENT)
def apagar(aviso_id: int) -> None:
    if avisos.pop(aviso_id, None) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "aviso não encontrado")
