"""D5: o conjunto de avaliação tem exemplos que medem alguma coisa, e o placar está certo."""

import re

import pytest
from app.classificacao import CATEGORIAS, URGENCIAS
from avaliacao.metricas import acerto
from scripts.avaliar import ler_exemplos, rodar

# ---------- o placar ----------


def ex(categoria: str, urgencia: str) -> dict:
    return {"texto": "um chamado", "categoria": categoria, "urgencia": urgencia}


def test_placar_tudo_certo():
    exemplos = [ex("bug", "alta"), ex("acesso", "baixa")]
    obtidos = [{"categoria": "bug", "urgencia": "alta"}, {"categoria": "acesso", "urgencia": "baixa"}]
    assert acerto(exemplos, obtidos) == {"categoria": 1.0, "urgencia": 1.0, "total": 1.0}


def test_placar_separa_categoria_urgencia_e_total():
    exemplos = [ex("bug", "alta"), ex("acesso", "baixa"), ex("pagamento", "alta"), ex("duvida", "media")]
    obtidos = [
        {"categoria": "bug", "urgencia": "alta"},  # as duas certas
        {"categoria": "acesso", "urgencia": "alta"},  # só a categoria
        {"categoria": "bug", "urgencia": "alta"},  # só a urgência
        {"categoria": "sugestao", "urgencia": "baixa"},  # nenhuma
    ]
    assert acerto(exemplos, obtidos) == {"categoria": 0.5, "urgencia": 0.5, "total": 0.25}


def test_revisao_humana_conta_como_erro():
    exemplos = [ex("bug", "alta"), ex("acesso", "baixa")]
    obtidos = [{"categoria": "bug", "urgencia": "alta"}, None]
    assert acerto(exemplos, obtidos) == {"categoria": 0.5, "urgencia": 0.5, "total": 0.5}


# ---------- os exemplos ----------

EXEMPLOS = ler_exemplos()
RE_DADO_PESSOAL = re.compile(
    r"\d{3}\.?\d{3}\.?\d{3}-?\d{2}"  # CPF
    r"|[\w.+-]+@[\w-]+\.[\w.]+"  # e-mail
    r"|\(?\d{2}\)?\s?9?\d{4}-?\d{4}"  # telefone
)


def test_tem_pelo_menos_10_exemplos():
    assert len(EXEMPLOS) >= 10, f"o conjunto tem {len(EXEMPLOS)} exemplos, e precisa de pelo menos 10"


def test_cada_exemplo_e_valido():
    for i, e in enumerate(EXEMPLOS, start=1):
        assert set(e) == {"texto", "categoria", "urgencia"}, (
            f"linha {i}: os campos são texto, categoria e urgencia"
        )
        assert len(e["texto"].strip()) >= 15, f"linha {i}: o texto é curto demais para ser um chamado"
        assert e["categoria"] in CATEGORIAS, f"linha {i}: categoria {e['categoria']!r} não existe"
        assert e["urgencia"] in URGENCIAS, f"linha {i}: urgência {e['urgencia']!r} não existe"


def test_cobre_todas_as_categorias_e_urgencias():
    assert {e["categoria"] for e in EXEMPLOS} == set(CATEGORIAS), (
        "inclua pelo menos um exemplo de cada categoria"
    )
    assert {e["urgencia"] for e in EXEMPLOS} == set(URGENCIAS), (
        "inclua pelo menos um exemplo de cada urgência"
    )


def test_nao_repete_texto():
    textos = [e["texto"].strip().lower() for e in EXEMPLOS]
    assert len(textos) == len(set(textos)), "tem exemplo repetido"


@pytest.mark.parametrize("e", EXEMPLOS, ids=lambda e: e["texto"][:30])
def test_sem_dados_pessoais(e):
    assert not RE_DADO_PESSOAL.search(e["texto"]), "o exemplo tem CPF, e-mail ou telefone: invente sem"


def test_o_relatorio_e_gerado():
    placar, relatorio = rodar()
    assert set(placar) == {"categoria", "urgencia", "total"}
    assert "# Avaliação do classificador" in relatorio
