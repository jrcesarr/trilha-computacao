from contextlib import asynccontextmanager

from fastapi import FastAPI

from . import codigos
from .db import Base, SessionLocal, engine
from .routers import admin, pedidos, perfil, produtos, sessao
from .semente import escrever_config_do_servidor, semear


@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    codigos.carregar()
    Base.metadata.create_all(engine)
    with SessionLocal() as s:
        semear(s, codigos.codigos)
    escrever_config_do_servidor(codigos.codigos)
    yield


app = FastAPI(title="Loja do M18", lifespan=ciclo_de_vida)
app.include_router(sessao.router)
app.include_router(pedidos.router)
app.include_router(produtos.router)
app.include_router(perfil.router)
app.include_router(admin.router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
