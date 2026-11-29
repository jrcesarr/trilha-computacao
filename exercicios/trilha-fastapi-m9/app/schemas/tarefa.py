from pydantic import BaseModel


class Tarefa(BaseModel):
    """Uma tarefa como a API devolve."""

    id: int
    titulo: str
    feita: bool


# D3: crie aqui o modelo TarefaCriar, com o que o cliente manda para criar uma tarefa.
