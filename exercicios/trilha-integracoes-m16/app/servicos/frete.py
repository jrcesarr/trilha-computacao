"""A integração com a API de frete. O resto do código só conhece calcular_frete."""

import time  # noqa: F401  (você vai precisar para esperar entre as tentativas)

import httpx

from ..config import chave_do_frete, url_do_frete


class FreteIndisponivel(Exception):
    """A API de frete não respondeu direito. Não é culpa de quem está comprando."""


# D5: esta chamada espera para sempre se a API travar, e não confere a resposta.
# Ponha um timeout, tente de novo no 429 e no 500 (no máximo 3 tentativas, respeitando o
# Retry-After do 429), e levante FreteIndisponivel quando não der.
def calcular_frete(cep: str, cliente: httpx.Client) -> float:
    r = cliente.get(
        f"{url_do_frete()}/frete",
        params={"cep": cep},
        headers={"Authorization": f"Bearer {chave_do_frete()}"},
    )
    return r.json()["valor"]
