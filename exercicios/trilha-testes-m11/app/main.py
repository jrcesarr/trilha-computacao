"""O catálogo com login do M10, já pronto. Rode com: uv run fastapi dev app/main.py"""

from fastapi import FastAPI

from app.routers import itens

app = FastAPI(title="Catálogo da Trilha")
app.include_router(itens.router)
