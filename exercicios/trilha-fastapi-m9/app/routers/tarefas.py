from fastapi import APIRouter

from app.schemas.tarefa import Tarefa
from app.services import tarefas as servico

router = APIRouter(prefix="/tarefas", tags=["tarefas"])


@router.get("", response_model=list[Tarefa])
def listar_tarefas():
    return servico.listar()


# D3: crie aqui o POST /tarefas.

# D4: crie aqui o GET /tarefas/{id}.
