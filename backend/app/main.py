"""Ponto de entrada da API: `uv run uvicorn app.main:app --reload`."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import config
from .rotas import desafios, dicionario, eu, exercicios, modulos, tl, trilhas


def criar_app() -> FastAPI:
    app = FastAPI(title="Trilha Computação", version="0.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config().cors_origens,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.get("/saude", tags=["infra"])
    def saude() -> dict[str, str]:
        return {"status": "ok"}

    for modulo in (eu, trilhas, modulos, desafios, dicionario, tl, exercicios):
        app.include_router(modulo.router)

    return app


app = criar_app()
