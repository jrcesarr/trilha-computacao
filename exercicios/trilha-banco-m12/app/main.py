"""O catálogo, agora com banco. Rode com: uv run fastapi dev app/main.py

Antes da primeira vez, crie as tabelas: uv run alembic upgrade head
"""

from fastapi import FastAPI

from app.routers import itens

app = FastAPI(title="Catálogo da Trilha")
app.include_router(itens.router)
