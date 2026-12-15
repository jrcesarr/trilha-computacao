"""Correção no servidor dos desafios objetivos (seção 5 da especificação).

O gabarito vem de `desafios.dados` e nunca sai do servidor. Cada tipo tem um
formato de resposta, validado antes de corrigir:

| tipo                | resposta                                             |
|---------------------|------------------------------------------------------|
| multipla_escolha    | {"escolhidas": ["b"]}                                |
| critique_resposta   | {"escolhidas": ["a"]}                                |
| ordenar             | {"ordem": ["a", "b", "c"]}                           |
| associar            | {"pares": {"pwd": "Mostra a pasta atual", ...}}      |
| encontre_problema   | {"linhas": [3], "motivo": ["a"]} (motivo, se houver) |
| numerica            | {"valor": 0.42}                                      |

Os outros tipos são corrigidos no navegador ou pela API do GitHub e ficam para depois.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any

from pydantic import BaseModel, ConfigDict, ValidationError


class RespostaInvalida(ValueError):
    """A resposta não tem o formato esperado para o tipo do desafio."""


class TipoNaoCorrigidoNoServidor(ValueError):
    """O tipo existe, mas não é corrigido por aqui."""


@dataclass
class Resultado:
    correta: bool
    # Só em encontre_problema: diz se acertou a linha e o motivo, para o bixo saber o que rever.
    partes: dict[str, bool] = field(default_factory=dict)


class _Resposta(BaseModel):
    model_config = ConfigDict(extra="forbid")


class _Escolhidas(_Resposta):
    escolhidas: list[str]


class _Ordem(_Resposta):
    ordem: list[str]


class _Pares(_Resposta):
    pares: dict[str, str]


class _LinhasEMotivo(_Resposta):
    linhas: list[int]
    motivo: list[str] = []


class _Valor(_Resposta):
    valor: float


def _ler(modelo: type[_Resposta], resposta: Any) -> Any:
    try:
        return modelo.model_validate(resposta)
    except ValidationError as e:
        raise RespostaInvalida(str(e)) from e


def _mesmo_conjunto(a: list, b: list) -> bool:
    return set(a) == set(b) and len(a) == len(set(a))


def _linhas_certas(marcadas: list[int], gabarito: dict[str, Any]) -> bool:
    """Nenhuma linha errada, pelo menos `minimo_linhas` certas e todas as obrigatórias."""
    certas = set(gabarito["linhas_corretas"])
    marcadas_set = set(marcadas)
    if len(marcadas) != len(marcadas_set) or marcadas_set - certas:
        return False
    minimo = gabarito.get("minimo_linhas") or len(certas)
    return len(marcadas_set) >= minimo and set(gabarito.get("linhas_obrigatorias", [])) <= marcadas_set


def corrigir(tipo: str, gabarito: dict[str, Any], resposta: Any) -> Resultado:
    match tipo:
        case "multipla_escolha":
            r = _ler(_Escolhidas, resposta)
            return Resultado(_mesmo_conjunto(r.escolhidas, gabarito["corretas"]))
        case "critique_resposta":
            r = _ler(_Escolhidas, resposta)
            return Resultado(_mesmo_conjunto(r.escolhidas, gabarito["analise"]["corretas"]))
        case "ordenar":
            r = _ler(_Ordem, resposta)
            return Resultado(r.ordem in gabarito["ordens_validas"])
        case "associar":
            r = _ler(_Pares, resposta)
            certo = {p["esquerda"]: p["direita"] for p in gabarito["pares"]}
            return Resultado(r.pares == certo)
        case "encontre_problema":
            r = _ler(_LinhasEMotivo, resposta)
            partes = {"linhas": _linhas_certas(r.linhas, gabarito)}
            if gabarito.get("motivo"):
                partes["motivo"] = _mesmo_conjunto(r.motivo, gabarito["motivo"]["corretas"])
            return Resultado(all(partes.values()), partes)
        case "numerica":
            r = _ler(_Valor, resposta)
            if not math.isfinite(r.valor):
                raise RespostaInvalida("o valor precisa ser um número finito")
            return Resultado(abs(r.valor - gabarito["valor"]) <= gabarito.get("tolerancia", 0) + 1e-9)
        case _:
            raise TipoNaoCorrigidoNoServidor(tipo)


TIPOS_CORRIGIDOS_NO_SERVIDOR = {
    "multipla_escolha",
    "critique_resposta",
    "ordenar",
    "associar",
    "encontre_problema",
    "numerica",
}
