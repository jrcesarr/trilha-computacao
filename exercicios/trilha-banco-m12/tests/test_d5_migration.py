"""D5: a migration que adiciona a coluna prazo em itens."""

from alembic import command
from alembic.script import ScriptDirectory
from sqlalchemy import Date, inspect

from app.modelos import Item
from tests.conftest import config_alembic


def _colunas(engine) -> dict:
    return {c["name"]: c for c in inspect(engine).get_columns("itens")}


def test_o_modelo_tem_prazo():
    assert "prazo" in Item.__table__.columns, "Adicione prazo ao modelo Item, em app/modelos.py."
    coluna = Item.__table__.columns["prazo"]
    assert isinstance(coluna.type, Date), "O prazo é só a data, sem hora: use Date."
    assert coluna.nullable, "Os itens que já existem não têm prazo: a coluna precisa aceitar vazio."


def test_existe_uma_migration_nova():
    script = ScriptDirectory.from_config(config_alembic())
    heads = script.get_heads()
    assert len(heads) == 1, f"Há mais de uma migration no topo: {heads}. Cada uma precisa apontar para a anterior."
    assert heads[0] != "0001", "Crie a migration com: uv run alembic revision --autogenerate -m 'prazo em itens'"


def test_upgrade_cria_a_coluna(banco):
    colunas = _colunas(banco)
    assert "prazo" in colunas, "Depois do upgrade, a tabela itens precisa ter a coluna prazo."
    assert colunas["prazo"]["nullable"]


def test_downgrade_desfaz(banco):
    command.downgrade(config_alembic(), "-1")
    assert "prazo" not in _colunas(banco), "O downgrade precisa apagar a coluna prazo."
    assert "nome" in _colunas(banco), "O downgrade apagou mais do que devia."
    command.upgrade(config_alembic(), "head")
    assert "prazo" in _colunas(banco), "Depois do downgrade, o upgrade precisa funcionar de novo."


def test_a_migration_bate_com_o_modelo(banco):
    # Falha se o modelo tem algo que nenhuma migration criou (ou o contrário).
    command.check(config_alembic())
