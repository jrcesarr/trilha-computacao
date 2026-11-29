"""Testes da cópia de content/ para o banco."""

import pytest
from sqlalchemy import select

from app.banco import modelos as db
from app.conteudo.carregar import carregar
from app.conteudo.sincronizar import ordem_do_desafio, sincronizar

from .conftest import CONTENT


def test_sincroniza_o_conteudo_do_repositorio(sessao):
    conteudo = carregar(CONTENT)
    resumo = sincronizar(conteudo, sessao)
    sessao.commit()

    assert resumo.gravados["modulos"] == len(conteudo.modulos)
    assert resumo.orfaos == []
    m01 = sessao.get(db.Modulo, "nucleo.M01")
    assert m01.titulo == "Ambiente e terminal"
    d1 = sessao.get(db.Desafio, "nucleo.M01.D1")
    assert d1.tipo == "multipla_escolha"
    assert d1.ordem == 1
    assert d1.dados["corretas"] == ["b"]  # o gabarito fica no banco, nunca vai para o navegador


def test_rodar_duas_vezes_nao_duplica(sessao):
    c = carregar(CONTENT)
    sincronizar(c, sessao)
    sessao.commit()
    sincronizar(c, sessao)
    sessao.commit()
    assert len(sessao.scalars(select(db.Desafio)).all()) == sum(len(m.desafios) for m in c.modulos.values())


def test_avisa_orfaos_sem_apagar(sessao):
    c = carregar(CONTENT)
    sincronizar(c, sessao)
    sessao.add(db.Termo(id="termo-antigo", dados={}))
    sessao.commit()

    resumo = sincronizar(c, sessao)
    assert resumo.orfaos == ["termo termo-antigo"]
    assert sessao.get(db.Termo, "termo-antigo") is not None


def test_recusa_conteudo_invalido(sessao):
    c = carregar(CONTENT)
    c.erros.append("erro qualquer")
    with pytest.raises(ValueError, match="conteúdo inválido"):
        sincronizar(c, sessao)


def test_ordem_pelo_numero():
    assert ordem_do_desafio("nucleo.M01.D10") == 10


def test_conteudo_do_arquivo_da_dica_vai_junto(sessao, tmp_path):
    import shutil

    import yaml

    destino = tmp_path / "content"
    shutil.copytree(CONTENT, destino)
    pasta = next((destino / "trilhas" / "nucleo").glob("M01*")) / "desafios"
    (pasta / "D1-dica.sh").write_text("cd ..\n", encoding="utf-8")
    arq = pasta / "D1-navegar.yaml"
    dados = yaml.safe_load(arq.read_text(encoding="utf-8"))
    dados["dica"] = {"texto": "Veja o exemplo.", "arquivo": "D1-dica.sh"}
    arq.write_text(yaml.safe_dump(dados, allow_unicode=True), encoding="utf-8")

    sincronizar(carregar(destino), sessao)
    assert sessao.get(db.Desafio, "nucleo.M01.D1").dados["dica"]["conteudo"] == "cd ..\n"
