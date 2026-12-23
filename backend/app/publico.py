"""O que o navegador pode ver de um desafio.

A visão é montada por lista de campos permitidos, não removendo o gabarito:
um campo novo no formato só aparece no front se for incluído aqui de propósito.
"""

from __future__ import annotations

import random
from typing import Any

LINGUAGENS_DO_EDITOR = {"html", "js", "ts", "python", "sql", "texto"}
CAMPOS_COMUNS = ("id", "tipo", "titulo", "obrigatorio", "dificuldade", "depende_de", "enunciado")


def _embaralhar(itens: list, semente: str) -> list:
    """Embaralha sempre do mesmo jeito para a mesma pessoa e desafio, para a tela não mudar ao recarregar.

    Se a ordem embaralhada sair igual à original (e houver mais de um item), gira uma posição,
    para não entregar a resposta de um `ordenar`.
    """
    copia = list(itens)
    random.Random(semente).shuffle(copia)
    if len(copia) > 1 and copia == list(itens):
        copia = copia[1:] + copia[:1]
    return copia


def _alternativas(campos: dict[str, Any]) -> dict[str, Any]:
    return {"multiplas": campos.get("multiplas", False), "alternativas": campos["alternativas"]}


def visao_publica(dados: dict[str, Any], semente: str, *, acertou: bool = False) -> dict[str, Any]:
    """`semente` deve identificar a pessoa e o desafio (por exemplo, `usuario_id:desafio_id`)."""
    tipo = dados["tipo"]
    v: dict[str, Any] = {k: dados.get(k) for k in CAMPOS_COMUNS}
    v["tem_dica"] = dados.get("dica") is not None
    v["suportado"] = True

    match tipo:
        case "multipla_escolha":
            v |= _alternativas(dados)
        case "critique_resposta":
            v |= {"pergunta": dados["pergunta"], "resposta_ia": dados["resposta_ia"]}
            v["analise"] = _alternativas(dados["analise"])
        case "ordenar":
            v["blocos"] = _embaralhar(dados["blocos"], semente)
        case "associar":
            v["esquerda"] = [p["esquerda"] for p in dados["pares"]]
            # Sem repetir as opções: com direita_repete, "revert" aparece uma vez só.
            direita = list(dict.fromkeys(p["direita"] for p in dados["pares"]))
            v["direita"] = _embaralhar(direita, semente)
            v["direita_repete"] = dados.get("direita_repete", False)
        case "encontre_problema":
            v |= {"codigo": dados["codigo"], "linguagem": dados["linguagem"]}
            v["motivo"] = _alternativas(dados["motivo"]) if dados.get("motivo") else None
        case "numerica":
            pass
        case "repositorio":
            v |= {"repositorio_modelo": dados["repositorio_modelo"], "verificacoes": dados["verificacoes"]}
            v["job_do_ci"] = dados.get("job_do_ci")
        case "editor_codigo":
            # Os testes vão para o navegador, onde rodam (DECISÃO 2). Por enquanto: html, js e ts.
            v |= {k: dados[k] for k in ("linguagem", "codigo_inicial", "codigo_testes")}
            v["pagina"] = dados.get("codigo_pagina")
            v["suportado"] = dados["linguagem"] in LINGUAGENS_DO_EDITOR
        case "codigo_verificacao":
            v["como_obter"] = dados["como_obter"]
            # Quantos códigos existem e quantos bastam. Quais são as falhas, não: isso é o desafio.
            falhas = dados.get("falhas") or []
            v["quantos_codigos"] = len(falhas) or 1
            v["minimo_codigos"] = dados.get("minimo_certos") or len(falhas) or 1
        case "simulador_terminal":
            # O terminal roda no navegador, então os comandos aceitos vão junto (DECISÃO 2).
            # A correção confere de novo, no servidor, os comandos que o bixo digitou.
            v["cenario"] = [
                {
                    "objetivo": p["objetivo"],
                    "prompt": p.get("prompt", "$"),
                    "aceita": p["aceita"],
                    "saida": p.get("saida", ""),
                    "erro_comum": [
                        {"padrao": e["padrao"], "mensagem": e["mensagem"]} for e in p.get("erro_comum", [])
                    ],
                }
                for p in dados["cenario"]
            ]
        case _:
            v["suportado"] = False

    # O porquê da resposta só aparece depois do acerto (seção 4).
    if acertou:
        v["explicacao_pos"] = dados.get("explicacao_pos")
    return v
