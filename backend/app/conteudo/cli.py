"""Uso: uv run validar-conteudo [caminho/para/content]

Sai com código 1 se houver qualquer erro, para o CI falhar no PR.
"""

import sys
from pathlib import Path

from .carregar import carregar


def main() -> int:
    raiz = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[3] / "content"
    c = carregar(raiz)
    if c.erros:
        print(f"{len(c.erros)} erro(s) em {raiz}:")
        for e in c.erros:
            print(f"  - {e}")
        return 1
    n_desafios = sum(len(m.desafios) for m in c.modulos.values())
    print(
        f"Conteúdo válido: {len(c.trilhas)} trilha(s), {len(c.modulos)} módulo(s), "
        f"{n_desafios} desafio(s), {len(c.termos)} termo(s)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
