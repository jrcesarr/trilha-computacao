from fastapi import FastAPI

from .db import Base, engine
from .routers import frete, webhook

# No projeto, as tabelas vêm das migrations do Alembic (M12). Aqui, para simplificar, o app cria.
Base.metadata.create_all(engine)

app = FastAPI(title="Loja do M16")
app.include_router(webhook.router)
app.include_router(frete.router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
