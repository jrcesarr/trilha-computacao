"""Confere se os seus testes pegam bugs.

Roda os seus testes contra o código certo (precisam passar) e depois contra cada
versão com bug plantado da pasta de mutantes (precisam falhar).

    uv run python scripts/mutacao.py app/desconto.py tests/test_desconto.py mutantes/d3
"""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
IGNORAR = shutil.ignore_patterns(".venv", ".git", "__pycache__", ".pytest_cache", "node_modules", "front")


def rodar_testes(pasta: Path, teste: str) -> int:
    r = subprocess.run(
        [sys.executable, "-m", "pytest", "-q", "-x", "-p", "no:cacheprovider", teste],
        cwd=pasta,
        capture_output=True,
        text=True,
    )
    return r.returncode


def main(alvo: str, teste: str, mutantes: str) -> int:
    codigo = rodar_testes(RAIZ, teste)
    if codigo != 0:
        print(f"Os seus testes precisam passar no código certo, e não passaram (saída {codigo}).")
        print(f"Rode: uv run pytest {teste}")
        return 1
    print("Os seus testes passam no código certo.")

    sobreviventes = []
    for mutante in sorted((RAIZ / mutantes).glob("*.py")):
        with tempfile.TemporaryDirectory() as tmp:
            copia = Path(tmp) / "repo"
            shutil.copytree(RAIZ, copia, ignore=IGNORAR)
            shutil.copy(mutante, copia / alvo)
            codigo = rodar_testes(copia, teste)
        if codigo == 1:
            print(f"  pegou o bug {mutante.stem}")
        else:
            print(f"  NÃO pegou o bug {mutante.stem}: os testes passaram com o código errado")
            sobreviventes.append(mutante.stem)

    if sobreviventes:
        print(f"\nFaltam testes para: {', '.join(sobreviventes)}.")
        print(f"Compare {alvo} com o arquivo do bug em {mutantes}/ para ver o que mudou.")
        return 1
    print("\nOs seus testes pegaram todos os bugs.")
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:4]))
