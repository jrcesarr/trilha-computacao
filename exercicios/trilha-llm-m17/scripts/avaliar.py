"""Roda o classificador em todos os exemplos de avaliacao/exemplos.jsonl e mostra o placar.

    uv run python scripts/avaliar.py

Usa o LLM simulado, para rodar sem chave e sem custo. Para avaliar o modelo de verdade, troque
o cliente pelo de app/llm.py (cada exemplo vira uma chamada paga).
"""

import json
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.classificacao import classificar  # noqa: E402
from app.llm_simulado import ClassificadorDePalavras  # noqa: E402
from avaliacao.metricas import acerto  # noqa: E402

PASTA = Path(__file__).resolve().parents[1] / "avaliacao"


def ler_exemplos(arquivo: Path = PASTA / "exemplos.jsonl") -> list[dict[str, Any]]:
    linhas = arquivo.read_text(encoding="utf-8").splitlines()
    return [json.loads(linha) for linha in linhas if linha.strip()]


def como_dict(resultado: Any) -> dict[str, Any] | None:
    if resultado is None:
        return None
    return resultado.model_dump() if hasattr(resultado, "model_dump") else dict(resultado)


def rodar() -> tuple[dict[str, float], str]:
    exemplos = ler_exemplos()
    cliente = ClassificadorDePalavras()
    obtidos = [como_dict(classificar(e["texto"], cliente, "simulado")) for e in exemplos]
    placar = acerto(exemplos, obtidos)

    linhas = [
        "# Avaliação do classificador",
        "",
        f"{len(exemplos)} exemplos.",
        "",
        "| | Acerto |",
        "|---|---|",
        *(f"| {campo} | {valor:.0%} |" for campo, valor in placar.items()),
        "",
        "## Os que erraram",
        "",
    ]
    for e, o in zip(exemplos, obtidos, strict=True):
        if o is None:
            linhas.append(f"- {e['texto']}: foi para revisão humana")
        elif (o["categoria"], o["urgencia"]) != (e["categoria"], e["urgencia"]):
            linhas.append(
                f"- {e['texto']}: esperado {e['categoria']}/{e['urgencia']},"
                f" veio {o['categoria']}/{o['urgencia']}"
            )
    relatorio = "\n".join(linhas) + "\n"
    (PASTA / "relatorio.md").write_text(relatorio, encoding="utf-8")
    return placar, relatorio


if __name__ == "__main__":
    print(rodar()[1])
