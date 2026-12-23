"""As tarefas ficam em memória: reiniciar a API apaga tudo. No M12, isto vira um banco."""

from app.schemas.tarefa import Tarefa

_tarefas: dict[int, Tarefa] = {}
_proximo_id = 1


def listar() -> list[Tarefa]:
    return list(_tarefas.values())


def criar(titulo: str) -> Tarefa:
    global _proximo_id
    tarefa = Tarefa(id=_proximo_id, titulo=titulo, feita=False)
    _tarefas[tarefa.id] = tarefa
    _proximo_id += 1
    return tarefa


def buscar(id: int) -> Tarefa | None:
    """Devolve a tarefa, ou None se não existe."""
    return _tarefas.get(id)


def limpar() -> None:
    """Para os testes: volta ao estado inicial."""
    global _proximo_id
    _tarefas.clear()
    _proximo_id = 1
