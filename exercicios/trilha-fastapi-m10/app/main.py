"""O catálogo, agora com login. Rode com: uv run fastapi dev app/main.py"""

from fastapi import FastAPI

from app.routers import itens

app = FastAPI(title="Catálogo da Trilha")

# D5: o CORSMiddleware entra aqui, liberando só o front do Vite.


app.include_router(itens.router)
