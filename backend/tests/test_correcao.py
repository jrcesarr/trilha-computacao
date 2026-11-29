"""Testes da correção no servidor e da visão pública dos desafios."""

import pytest

from app.conteudo.carregar import carregar
from app.conteudo.sincronizar import dados_do_desafio
from app.correcao import RespostaInvalida, TipoNaoCorrigidoNoServidor, corrigir
from app.publico import visao_publica

from .conftest import CONTENT

# Como ficam no banco depois de sincronizar, com o conteúdo dos arquivos citados.
DESAFIOS = {
    d.id: dados_do_desafio(d, m.pasta / "desafios")
    for m in carregar(CONTENT).modulos.values()
    for d in m.desafios
}
CAMPOS_DE_GABARITO = {
    "corretas",
    "ordens_validas",
    "pares",
    "linhas_corretas",
    "linhas_obrigatorias",
    "minimo_linhas",
    "minimo_certos",
    "minimo_corretas",
    "falhas",  # codigo_verificacao com vários códigos: quais falhas existem
    "valor",
    "tolerancia",
    "nomes_testes",
    "dica",  # só sai pela rota da dica, que registra a abertura
}


def _chaves(obj) -> set[str]:
    if isinstance(obj, dict):
        return set(obj) | {k for v in obj.values() for k in _chaves(v)}
    if isinstance(obj, list):
        return {k for v in obj for k in _chaves(v)}
    return set()


# ---------- correção ----------


@pytest.mark.parametrize(
    ("desafio", "certa", "errada"),
    [
        ("nucleo.M01.D1", {"escolhidas": ["b"]}, {"escolhidas": ["a"]}),
        ("nucleo.M01.D2", {"ordem": ["a", "b", "c"]}, {"ordem": ["b", "a", "c"]}),
        ("nucleo.M01.D6", {"linhas": [3], "motivo": ["a"]}, {"linhas": [7], "motivo": ["a"]}),
        ("nucleo.M01.D7", {"escolhidas": ["a"]}, {"escolhidas": ["b"]}),
    ],
)
def test_certa_e_errada(desafio, certa, errada):
    d = DESAFIOS[desafio]
    assert corrigir(d["tipo"], d, certa).correta
    assert not corrigir(d["tipo"], d, errada).correta


def test_associar():
    d = DESAFIOS["nucleo.M01.D3"]
    certo = {p["esquerda"]: p["direita"] for p in d["pares"]}
    assert corrigir("associar", d, {"pares": certo}).correta
    trocado = dict(certo, pwd=certo["ls"], ls=certo["pwd"])
    assert not corrigir("associar", d, {"pares": trocado}).correta


def test_associar_com_minimo_de_certos():
    pares = [{"esquerda": str(i), "direita": "par" if i % 2 == 0 else "ímpar"} for i in range(4)]
    d = {"pares": pares, "direita_repete": True, "minimo_certos": 3}
    certo = {p["esquerda"]: p["direita"] for p in pares}
    assert corrigir("associar", d, {"pares": certo}).correta
    assert corrigir("associar", d, {"pares": dict(certo, **{"0": "ímpar"})}).correta  # 3 de 4
    assert not corrigir("associar", d, {"pares": dict(certo, **{"0": "ímpar", "1": "par"})}).correta
    assert not corrigir("associar", d, {"pares": {k: v for k, v in certo.items() if k != "3"}}).correta


def test_multiplas_exige_o_conjunto_exato():
    d = DESAFIOS["nucleo.M01.D4"]
    assert d["multiplas"]
    certas = d["corretas"]
    assert corrigir("multipla_escolha", d, {"escolhidas": list(reversed(certas))}).correta
    assert not corrigir("multipla_escolha", d, {"escolhidas": certas[:1]}).correta
    assert not corrigir("multipla_escolha", d, {"escolhidas": [*certas, certas[0]]}).correta


def test_encontre_problema_diz_qual_parte_errou():
    d = DESAFIOS["nucleo.M01.D6"]
    r = corrigir("encontre_problema", d, {"linhas": [3], "motivo": ["b"]})
    assert not r.correta
    assert r.partes == {"linhas": True, "motivo": False}


def test_numerica_com_tolerancia():
    d = {"valor": 0.5, "tolerancia": 0.01}
    assert corrigir("numerica", d, {"valor": 0.505}).correta
    assert not corrigir("numerica", d, {"valor": 0.52}).correta
    with pytest.raises(RespostaInvalida):
        corrigir("numerica", d, {"valor": float("nan")})


def test_multipla_com_minimo_de_corretas():
    d = {
        "tipo": "multipla_escolha",
        "multiplas": True,
        "corretas": ["a", "b", "c", "d"],
        "minimo_corretas": 3,
    }

    def certa(*ids: str) -> bool:
        return corrigir("multipla_escolha", d, {"escolhidas": list(ids)}).correta

    assert certa("a", "b", "c")
    assert certa("a", "b", "c", "d")
    assert not certa("a", "b")  # poucas
    assert not certa("a", "b", "c", "e")  # uma errada estraga
    assert not certa("a", "a", "b")  # repetida não conta duas vezes


@pytest.mark.parametrize("resposta", [None, {}, {"escolhidas": "b"}, {"escolhidas": ["b"], "extra": 1}])
def test_resposta_em_formato_errado(resposta):
    with pytest.raises(RespostaInvalida):
        corrigir("multipla_escolha", DESAFIOS["nucleo.M01.D1"], resposta)


def test_tipo_corrigido_fora_do_servidor():
    with pytest.raises(TipoNaoCorrigidoNoServidor):
        corrigir("repositorio", {}, {})


TERMINAL = {
    "tipo": "simulador_terminal",
    "cenario": [
        {"objetivo": "Entre na VM", "aceita": [r"^ssh\s+ubuntu@1\.2\.3\.4$"], "saida": "Bem-vindo"},
        {
            "objetivo": "Atualize a lista de pacotes",
            "prompt": "ubuntu@vm:~$",
            "aceita": [r"^sudo apt(-get)? update$"],
            "erro_comum": [{"padrao": r"^apt update$", "mensagem": "Faltou o sudo."}],
        },
    ],
}


def _terminal(*comandos: str) -> bool:
    return corrigir("simulador_terminal", TERMINAL, {"comandos": list(comandos)}).correta


def test_simulador_confere_cada_comando_no_seu_passo():
    assert _terminal("ssh ubuntu@1.2.3.4", " sudo apt update ")
    assert _terminal("ssh ubuntu@1.2.3.4", "sudo apt-get update")
    # Comando de outro passo, ordem trocada e passo faltando não valem.
    assert not _terminal("ssh ubuntu@1.2.3.4", "apt update")
    assert not _terminal("sudo apt update", "ssh ubuntu@1.2.3.4")
    assert not _terminal("ssh ubuntu@1.2.3.4")
    with pytest.raises(RespostaInvalida):
        _terminal("x" * 501, "y")


def test_visao_publica_do_simulador():
    v = visao_publica(TERMINAL, "u1:d")
    assert v["suportado"]
    assert [p["prompt"] for p in v["cenario"]] == ["$", "ubuntu@vm:~$"]
    assert v["cenario"][1]["erro_comum"] == [{"padrao": r"^apt update$", "mensagem": "Faltou o sudo."}]


EDITOR = {
    "tipo": "editor_codigo",
    "linguagem": "html",
    "codigo_inicial": "<main></main>",
    "codigo_testes": "teste('centraliza', () => {})",
    "nomes_testes": ["centraliza na horizontal", "centraliza na vertical"],
}


def _rodou(**passou: bool) -> dict:
    return {"codigo": "<main></main>", "resultados": [{"nome": n, "passou": p} for n, p in passou.items()]}


def test_editor_exige_todos_os_testes_do_arquivo_aprovados():
    todos = {"centraliza na horizontal": True, "centraliza na vertical": True}
    assert corrigir("editor_codigo", EDITOR, _rodou(**todos)).correta

    r = corrigir("editor_codigo", EDITOR, _rodou(**(todos | {"centraliza na vertical": False})))
    assert not r.correta
    assert r.partes == {"centraliza na horizontal": True, "centraliza na vertical": False}

    # Mandar só os que passaram não adianta: o que falta conta como reprovado.
    assert not corrigir("editor_codigo", EDITOR, _rodou(**{"centraliza na horizontal": True})).correta


def test_editor_com_codigo_grande_demais():
    with pytest.raises(RespostaInvalida):
        corrigir("editor_codigo", EDITOR, {"codigo": "x" * 50_001, "resultados": []})


def test_visao_publica_do_editor():
    v = visao_publica(EDITOR, "u1:d")
    assert v["codigo_inicial"] == "<main></main>"
    assert v["codigo_testes"].startswith("teste(")
    assert "nomes_testes" not in v
    assert v["suportado"]
    assert v["pagina"] is None
    assert (
        visao_publica(EDITOR | {"linguagem": "js", "codigo_pagina": "<ul></ul>"}, "u1:d")["pagina"]
        == "<ul></ul>"
    )
    assert visao_publica(EDITOR | {"linguagem": "ts"}, "u1:d")["suportado"]
    assert visao_publica(EDITOR | {"linguagem": "python"}, "u1:d")["suportado"]
    assert visao_publica(EDITOR | {"linguagem": "sql"}, "u1:d")["suportado"]
    assert visao_publica(EDITOR | {"linguagem": "texto"}, "u1:d")["suportado"]
    assert not visao_publica(EDITOR | {"linguagem": "cobol"}, "u1:d")["suportado"]


# ---------- visão pública ----------


@pytest.mark.parametrize("desafio", sorted(DESAFIOS))
def test_visao_publica_nao_tem_gabarito(desafio):
    v = visao_publica(DESAFIOS[desafio], "u1:" + desafio)
    assert not (_chaves(v) & CAMPOS_DE_GABARITO)
    assert "explicacao_pos" not in v
    assert v["suportado"]


def test_explicacao_so_depois_do_acerto():
    d = DESAFIOS["nucleo.M01.D1"]
    assert visao_publica(d, "s", acertou=True)["explicacao_pos"] == d["explicacao_pos"]


def test_ordenar_nunca_mostra_a_ordem_certa_e_e_estavel():
    d = DESAFIOS["nucleo.M01.D2"]
    for semente in ("u1", "u2", "u3", "u4", "u5"):
        ids = [b["id"] for b in visao_publica(d, semente)["blocos"]]
        assert ids not in d["ordens_validas"] or len(d["ordens_validas"]) > 1
        assert ids == [b["id"] for b in visao_publica(d, semente)["blocos"]]


def test_associar_embaralha_so_a_direita():
    d = DESAFIOS["nucleo.M01.D3"]
    v = visao_publica(d, "u1")
    assert v["esquerda"] == [p["esquerda"] for p in d["pares"]]
    assert sorted(v["direita"]) == sorted(p["direita"] for p in d["pares"])
    assert v["direita"] != [p["direita"] for p in d["pares"]]


def test_associar_com_direita_repetida():
    d = {
        "tipo": "associar",
        "direita_repete": True,
        "pares": [
            {"esquerda": "Commit errado já na main", "direita": "revert"},
            {"esquerda": "Commit local com erro", "direita": "reset"},
            {"esquerda": "Segredo já enviado", "direita": "revert"},
        ],
        **{k: None for k in ("id", "titulo", "dificuldade", "enunciado")},
    }
    certo = {p["esquerda"]: p["direita"] for p in d["pares"]}
    assert corrigir("associar", d, {"pares": certo}).correta
    assert not corrigir("associar", d, {"pares": dict(certo, **{"Segredo já enviado": "reset"})}).correta

    v = visao_publica(d, "u1")
    assert sorted(v["direita"]) == ["reset", "revert"]  # cada opção aparece uma vez
    assert v["direita_repete"] is True


def test_encontre_problema_sem_motivo_e_com_minimo():
    d = {"linhas_corretas": [2, 5, 9], "minimo_linhas": 2, "linhas_obrigatorias": [5], "motivo": None}
    ok = lambda linhas: corrigir("encontre_problema", d, {"linhas": linhas}).correta  # noqa: E731
    assert ok([2, 5])
    assert ok([5, 9, 2])
    assert not ok([2, 9])  # falta a obrigatória
    assert not ok([5])  # só uma
    assert not ok([2, 5, 7])  # marcou uma linha sem problema
    assert corrigir("encontre_problema", d, {"linhas": [2, 5]}).partes == {"linhas": True}

    v = visao_publica({**d, "tipo": "encontre_problema", "codigo": "x", "linguagem": "diff"}, "s")
    assert v["motivo"] is None
    assert "minimo_linhas" not in v and "linhas_obrigatorias" not in v
