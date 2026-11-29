"""O placar da avaliação: quanto o classificador acertou nos exemplos."""

from typing import Any


# D5: devolva {"categoria": ..., "urgencia": ..., "total": ...}, cada valor entre 0 e 1:
# - "categoria": a fração dos exemplos com a categoria certa;
# - "urgencia": a fração com a urgência certa;
# - "total": a fração com as duas certas ao mesmo tempo.
# Um resultado None (o chamado foi para revisão humana) conta como erro nos três.
def acerto(exemplos: list[dict[str, Any]], obtidos: list[dict[str, Any] | None]) -> dict[str, float]:
    raise NotImplementedError
