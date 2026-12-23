"""A API de tarefas. Rode com: uv run fastapi dev app/main.py"""

from fastapi import FastAPI

from app.routers import tarefas, usuarios

app = FastAPI(title="Tarefas da Trilha")

# D5: o middleware que adiciona o header X-Tempo-Resposta entra aqui.


app.include_router(tarefas.router)
app.include_router(usuarios.router)


@app.get("/saude")
def saude() -> dict[str, str]:
    return {"status": "ok"}
