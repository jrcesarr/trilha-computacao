"""Os códigos do D3: um para cada falha, buscados na API da Trilha quando o app sobe.

Cada código depende do seu usuário do GitHub, então o de um colega não vale para você.
Dá para pegar os códigos direto nesta rota, sem achar falha nenhuma, e o site não tem como
saber. Não faça isso: o que vale é aprender a achar as falhas.
"""

import httpx

from . import config

FALHAS = ("idor", "injecao_sql", "xss", "segredo_no_codigo", "dependencia", "forca_bruta")

codigos: dict[str, str] = {f: "SEM-CODIGO" for f in FALHAS}


def carregar() -> None:
    if not (config.GITHUB and config.API_TRILHA):
        print("Sem GITHUB ou API_TRILHA no .env: o app funciona, mas sem os códigos do D3. Veja o README.")
        return
    try:
        r = httpx.get(
            f"{config.API_TRILHA}/exercicios/seguranca", params={"github": config.GITHUB}, timeout=10
        )
        r.raise_for_status()
        codigos.update(r.json()["codigos"])
    except httpx.HTTPError as e:
        print(f"Não deu para buscar os códigos na API da Trilha ({e}). O app sobe sem eles.")
