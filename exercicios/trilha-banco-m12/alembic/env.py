"""O Alembic usa o mesmo banco e os mesmos modelos da API."""

from alembic import context

from app import modelos  # noqa: F401  (registra as tabelas no Base)
from app.banco import Base, engine

config = context.config
alvo = Base.metadata


def rodar() -> None:
    with engine.connect() as conexao:
        context.configure(
            connection=conexao,
            target_metadata=alvo,
            render_as_batch=conexao.dialect.name == "sqlite",
        )
        with context.begin_transaction():
            context.run_migrations()


rodar()
