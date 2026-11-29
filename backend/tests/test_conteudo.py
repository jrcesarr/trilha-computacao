"""Testes do validador do conteúdo."""

import shutil
from pathlib import Path

import pytest
import yaml

from app.conteudo.carregar import carregar, encontrar_ciclo

CONTENT = Path(__file__).resolve().parents[2] / "content"
M01 = "trilhas/nucleo/M01-ambiente-e-terminal"


@pytest.fixture
def copia(tmp_path: Path) -> Path:
    destino = tmp_path / "content"
    shutil.copytree(CONTENT, destino)
    return destino


def _editar_yaml(caminho: Path, **mudancas) -> None:
    dados = yaml.safe_load(caminho.read_text(encoding="utf-8"))
    dados.update(mudancas)
    caminho.write_text(yaml.safe_dump(dados, allow_unicode=True), encoding="utf-8")


def _tem_erro(c, trecho: str) -> bool:
    return any(trecho in e for e in c.erros)


def test_conteudo_do_repositorio_e_valido():
    c = carregar(CONTENT)
    assert c.erros == []
    assert "nucleo.M01" in c.modulos


def test_termo_inexistente_no_texto(copia):
    md = copia / M01 / "modulo.md"
    md.write_text(md.read_text(encoding="utf-8") + "\nVeja [[nao-existe]].\n", encoding="utf-8")
    assert _tem_erro(carregar(copia), "[[nao-existe]]")


def test_termo_com_texto_alternativo(copia):
    md = copia / M01 / "modulo.md"
    md.write_text(
        md.read_text(encoding="utf-8") + "\nOs [[path|PATHs]] e os [[sumiu|sumidos]].\n", encoding="utf-8"
    )
    c = carregar(copia)
    assert _tem_erro(c, "[[sumiu]]")
    assert not _tem_erro(c, "[[path")


def test_dependencia_inexistente(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", depende_de=["nucleo.M01.D99"])
    assert _tem_erro(carregar(copia), "nucleo.M01.D99")


def test_ciclo_no_grafo(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", depende_de=["nucleo.M01.D2"])
    assert _tem_erro(carregar(copia), "ciclo")


def test_correta_que_nao_existe(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", corretas=["z"])
    assert _tem_erro(carregar(copia), "não existem")


def test_varias_corretas_sem_multiplas(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", corretas=["a", "b"])
    assert _tem_erro(carregar(copia), "exatamente 1")


def test_ordem_valida_incompleta(copia):
    _editar_yaml(copia / M01 / "desafios/D2-ordenar-comandos.yaml", ordens_validas=[["a", "b"]])
    assert _tem_erro(carregar(copia), "exatamente uma vez")


def test_campo_desconhecido(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", alternatvas=[])
    assert _tem_erro(carregar(copia), "alternatvas")


def test_tipo_desconhecido(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", tipo="texto_livre")
    assert _tem_erro(carregar(copia), "D1-navegar.yaml")


def test_linha_alem_do_codigo(copia):
    _editar_yaml(copia / M01 / "desafios/D6-encontre-o-problema.yaml", linhas_corretas=[50])
    assert _tem_erro(carregar(copia), "passam do fim")


def test_editor_sem_dica(copia):
    pasta = copia / M01 / "desafios"
    (pasta / "D8").mkdir()
    (pasta / "D8/inicial.ts").write_text("")
    (pasta / "D8/testes.ts").write_text("")
    (pasta / "D8-editor.yaml").write_text(
        yaml.safe_dump(
            {
                "id": "nucleo.M01.D8",
                "tipo": "editor_codigo",
                "enunciado": "x",
                "linguagem": "ts",
                "inicial": "D8/inicial.ts",
                "testes": "D8/testes.ts",
            }
        )
    )
    assert _tem_erro(carregar(copia), "precisa de dica")


def _editor(pasta: Path, testes: str) -> None:
    (pasta / "D8").mkdir()
    (pasta / "D8/inicial.html").write_text("<main></main>")
    (pasta / "D8/testes.js").write_text(testes)
    (pasta / "D8-editor.yaml").write_text(
        yaml.safe_dump(
            {
                "id": "nucleo.M01.D8",
                "tipo": "editor_codigo",
                "enunciado": "x",
                "linguagem": "html",
                "inicial": "D8/inicial.html",
                "testes": "D8/testes.js",
                "dica": {"texto": "x"},
            }
        )
    )


def test_editor_sem_nenhum_teste(copia):
    _editor(copia / M01 / "desafios", "// nada aqui\n")
    assert _tem_erro(carregar(copia), "não tem nenhum teste")


def test_editor_com_testes_de_mesmo_nome(copia):
    _editor(copia / M01 / "desafios", "teste('a', () => {})\nteste(\"a\", () => {})\n")
    assert _tem_erro(carregar(copia), "mesmo nome")


def test_editor_valido(copia):
    _editor(copia / M01 / "desafios", "teste('a', () => {})\n  teste(\"b\", () => {})\n")
    assert carregar(copia).erros == []


def test_editor_com_pagina_so_em_js(copia):
    pasta = copia / M01 / "desafios"
    _editor(pasta, "teste('a', () => {})\n")
    (pasta / "D8/pagina.html").write_text("<ul></ul>")
    _editar_yaml(pasta / "D8-editor.yaml", pagina="D8/pagina.html")
    assert _tem_erro(carregar(copia), "pagina só vale com linguagem js ou ts")
    _editar_yaml(pasta / "D8-editor.yaml", linguagem="js", pagina="D8/nao-existe.html")
    assert _tem_erro(carregar(copia), "arquivo citado não existe: D8/nao-existe.html")


def test_id_fora_do_modulo(copia):
    _editar_yaml(copia / M01 / "desafios/D1-navegar.yaml", id="nucleo.M02.D1")
    assert _tem_erro(carregar(copia), "deveria começar com nucleo.M01.")


def test_encontrar_ciclo():
    assert encontrar_ciclo({"a": ["b"], "b": []}) is None
    assert encontrar_ciclo({"a": ["b"], "b": ["c"], "c": ["a"]}) == ["a", "b", "c", "a"]


def test_associar_direita_repetida_so_com_a_marcacao(copia):
    arq = copia / M01 / "desafios" / "D3-associar-comandos.yaml"
    dados = yaml.safe_load(arq.read_text(encoding="utf-8"))
    dados["pares"][1]["direita"] = dados["pares"][0]["direita"]
    arq.write_text(yaml.safe_dump(dados, allow_unicode=True), encoding="utf-8")
    assert _tem_erro(carregar(copia), "direita_repete")

    _editar_yaml(arq, direita_repete=True)
    assert carregar(copia).erros == []


def test_nomes_dos_testes_em_python():
    from app.conteudo.carregar import nomes_dos_testes

    testes = (
        '@teste("Soma os preços")\ndef _():\n    assert True\n\n'
        "@teste('Lista vazia dá 0')\ndef _():\n    pass\n"
    )
    assert nomes_dos_testes(testes) == ["Soma os preços", "Lista vazia dá 0"]


def test_job_do_ci_so_com_ci_verde(copia):
    arq = copia / "trilhas/nucleo/M03-html-css-tailwind/desafios/D5-landing-por-pr.yaml"
    _editar_yaml(arq, job_do_ci="D5 landing")
    assert _tem_erro(carregar(copia), "job_do_ci")

    _editar_yaml(arq, verificacoes=["pr_aberto", "ci_verde"])
    assert carregar(copia).erros == []


def test_simulador_terminal(copia):
    pasta = copia / M01 / "desafios"
    base = {
        "id": "nucleo.M01.D9",
        "titulo": "Terminal",
        "tipo": "simulador_terminal",
        "dificuldade": "facil",
        "enunciado": "Faça os passos.",
        "explicacao_pos": "Pronto.",
    }
    arq = pasta / "D9-terminal.yaml"
    passo = {"objetivo": "Liste a pasta", "aceita": ["^ls( -la)?$"], "saida": "a.txt"}
    arq.write_text(yaml.safe_dump(base | {"cenario": [passo]}, allow_unicode=True), encoding="utf-8")
    assert carregar(copia).erros == []

    # A regex também roda no navegador: grupo nomeado do Python não serve.
    _editar_yaml(arq, cenario=[passo | {"aceita": ["^(?P<cmd>ls)$"]}])
    assert _tem_erro(carregar(copia), "JavaScript")

    _editar_yaml(arq, cenario=[passo | {"aceita": []}])
    assert _tem_erro(carregar(copia), "aceita")

    _editar_yaml(arq, cenario=[])
    assert _tem_erro(carregar(copia), "cenario")


def test_minimo_corretas_so_com_multiplas(copia):
    arq = copia / M01 / "desafios"
    alvo = next(p for p in sorted(arq.glob("*.yaml")) if "multipla_escolha" in p.read_text(encoding="utf-8"))
    _editar_yaml(alvo, minimo_corretas=1)
    assert _tem_erro(carregar(copia), "minimo_corretas só vale com multiplas")


@pytest.mark.parametrize(
    ("mudancas", "erro"),
    [
        ({"exercicio": "seguranca"}, "tem várias falhas"),
        ({"falhas": [{"id": "idor", "nome": "x"}]}, "não tem: ['idor']"),
        (
            {"exercicio": "seguranca", "falhas": [{"id": "idor", "nome": "x"}], "minimo_certos": 2},
            "maior que o número de falhas",
        ),
        ({"minimo_certos": 1}, "só vale com falhas"),
    ],
)
def test_codigo_com_varias_falhas(copia, mudancas, erro):
    _editar_yaml(
        copia / "trilhas/nucleo/M07-como-a-internet-funciona/desafios/D5-codigo-no-header.yaml", **mudancas
    )
    assert _tem_erro(carregar(copia), erro)
