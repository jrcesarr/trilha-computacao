"""O catálogo. No Compose, a API sobe com as migrations aplicadas e fala com o serviço db."""

import os
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.banco import sessao
from app.routers import itens

app = FastAPI(title="Catálogo da Trilha")

# As origens do front vêm do ambiente, separadas por vírgula.
ORIGENS = [o.strip() for o in os.environ.get("ORIGENS_CORS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=ORIGENS, allow_methods=["GET", "POST", "DELETE"])

app.include_router(itens.router)


@app.get("/health")
def health(db: Annotated[Session, Depends(sessao)]) -> dict[str, str]:
    """Responde 200 só se a API consegue falar com o banco."""
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=503, detail="Sem conexão com o banco")
    return {"status": "ok", "banco": "ok"}
