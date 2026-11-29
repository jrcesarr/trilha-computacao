"""Os itens ficam em memória. Cada item tem um dono: o id do usuário que criou."""

from app.schemas.item import ItemCriar, ItemPublico

_itens: dict[int, ItemPublico] = {}
_proximo_id = 1


def listar() -> list[ItemPublico]:
    return list(_itens.values())


def buscar(id: int) -> ItemPublico | None:
    return _itens.get(id)


def criar(dados: ItemCriar, dono_id: str) -> ItemPublico:
    global _proximo_id
    item = ItemPublico(id=_proximo_id, dono_id=dono_id, **dados.model_dump())
    _itens[item.id] = item
    _proximo_id += 1
    return item


def apagar(id: int) -> None:
    _itens.pop(id, None)


def limpar() -> None:
    """Para os testes: volta ao estado inicial."""
    global _proximo_id
    _itens.clear()
    _proximo_id = 1
