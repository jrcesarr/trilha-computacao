"""Testes da cópia de content/ para o banco."""

import pytest
from sqlalchemy import select

from app.banco import modelos as db
from app.conteudo.carregar import carregar
from app.conteudo.sincronizar import ordem_do_desafio, sincronizar

from .conftest import CONTENT


def test_sincroniza_o_conteudo_do_repositorio(sessao):
    resumo = sincronizar(carregar(CONTENT), sessao)
    sessao.commit()

    assert resumo.gravados["modulos"] == 1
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
