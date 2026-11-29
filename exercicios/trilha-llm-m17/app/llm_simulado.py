"""LLMs de mentira, com a mesma cara do cliente da OpenAI: cliente.chat.completions.create(...).

Assim os testes e a avaliação rodam no CI sem chave, sem custo e sempre com o mesmo resultado.
"""

import json
import re
from types import SimpleNamespace
from typing import Any


def _resposta(conteudo: str) -> SimpleNamespace:
    mensagem = SimpleNamespace(content=conteudo)
    return SimpleNamespace(choices=[SimpleNamespace(message=mensagem)])


class _Simulado:
    def __init__(self) -> None:
        self.chamadas: list[dict[str, Any]] = []
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._criar))

    def _criar(self, **parametros: Any) -> SimpleNamespace:
        self.chamadas.append(parametros)
        return _resposta(self.responder(parametros))

    def responder(self, parametros: dict[str, Any]) -> str:
        raise NotImplementedError


class RespostasFixas(_Simulado):
    """Devolve as respostas dadas, em ordem. Depois da última, repete a última."""

    def __init__(self, *respostas: str) -> None:
        super().__init__()
        self.respostas = list(respostas)

    def responder(self, parametros: dict[str, Any]) -> str:
        return self.respostas.pop(0) if len(self.respostas) > 1 else self.respostas[0]


_CATEGORIAS = [
    ("acesso", r"senha|login|entrar|logar|acesso|bloquead"),
    ("pagamento", r"pag|cobr|boleto|pix|cart[aã]o|reembolso|fatura"),
    ("bug", r"erro|bug|trava|quebr|n[aã]o carrega|tela branca|n[aã]o funciona"),
    ("sugestao", r"seria (legal|bom)|sugest|poderia ter|ideia|gostaria que"),
]
_ALTA = r"n[aã]o consigo|urgente|duas vezes|perdi|fora do ar|ningu[eé]m consegue"
_BAIXA = r"seria (legal|bom)|sugest|ideia|d[uú]vida|como fa[cç]o|curiosidade"


class ClassificadorDePalavras(_Simulado):
    """Um "modelo" que classifica por palavras-chave. Erra como um modelo de verdade erraria:
    acerta o óbvio e se confunde com o texto ambíguo. Serve para a avaliação ter o que medir."""

    def responder(self, parametros: dict[str, Any]) -> str:
        texto = parametros["messages"][-1]["content"].lower()
        categoria = next((c for c, padrao in _CATEGORIAS if re.search(padrao, texto)), "duvida")
        if re.search(_ALTA, texto):
            urgencia = "alta"
        elif re.search(_BAIXA, texto):
            urgencia = "baixa"
        else:
            urgencia = "media"
        resumo = texto[:120].strip().capitalize()
        return json.dumps({"categoria": categoria, "urgencia": urgencia, "resumo": resumo})
