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
| editor_codigo       | {"codigo": "...", "resultados": [{"nome": "...", "passou": true}]} |
| simulador_terminal  | {"comandos": ["ssh ubuntu@1.2.3.4", "sudo apt update"]} |

O `editor_codigo` roda os testes no navegador (seção 6 da especificação). O servidor confere
que vieram resultados para todos os testes do arquivo, com os mesmos nomes, e que todos passaram.
Um bixo curioso consegue forjar isso; para uma trilha interna, o risco é aceito (DECISÃO 2).

O `simulador_terminal` também roda no navegador, mas aqui o servidor confere de novo: um
comando por passo, na ordem, e cada um precisa casar com uma das regex `aceita` do passo.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError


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


class _ResultadoTeste(_Resposta):
    nome: str = Field(max_length=300)
    passou: bool


class _Comandos(_Resposta):
    comandos: list[Annotated[str, Field(max_length=500)]] = Field(max_length=100)


class _CodigoTestado(_Resposta):
    codigo: str = Field(max_length=50_000)
    resultados: list[_ResultadoTeste] = Field(max_length=100)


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
            minimo = gabarito.get("minimo_corretas")
            if minimo:
                # Basta acertar algumas das corretas, mas nenhuma errada pode estar marcada.
                escolhidas = set(r.escolhidas)
                return Resultado(
                    len(escolhidas) == len(r.escolhidas)
                    and escolhidas <= set(gabarito["corretas"])
                    and len(escolhidas) >= minimo
                )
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
            if set(r.pares) != set(certo):
                return Resultado(False)
            certos = sum(r.pares[k] == v for k, v in certo.items())
            return Resultado(certos >= (gabarito.get("minimo_certos") or len(certo)))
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
        case "simulador_terminal":
            r = _ler(_Comandos, resposta)
            cenario = gabarito["cenario"]
            if len(r.comandos) != len(cenario):
                return Resultado(False)
            return Resultado(
                all(
                    any(re.search(padrao, comando.strip()) for padrao in passo["aceita"])
                    for comando, passo in zip(r.comandos, cenario, strict=True)
                )
            )
        case "editor_codigo":
            r = _ler(_CodigoTestado, resposta)
            passou = {t.nome: t.passou for t in r.resultados}
            partes = {nome: passou.get(nome, False) for nome in gabarito["nomes_testes"]}
            return Resultado(bool(partes) and all(partes.values()), partes)
        case _:
            raise TipoNaoCorrigidoNoServidor(tipo)


TIPOS_CORRIGIDOS_NO_SERVIDOR = {
    "multipla_escolha",
    "critique_resposta",
    "ordenar",
    "associar",
    "encontre_problema",
    "numerica",
    "editor_codigo",
    "simulador_terminal",
}
