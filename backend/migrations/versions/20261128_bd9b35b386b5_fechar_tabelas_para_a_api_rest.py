"""fechar tabelas para a API REST do Supabase

O Supabase publica o schema `public` pela API REST (PostgREST) para quem tem a chave
anon, que fica no navegador. Sem isto, qualquer bixo leria `desafios.dados`, com o
gabarito, direto do Supabase.

Ligar o RLS sem nenhuma política nega tudo para os papéis `anon` e `authenticated`.
A nossa API conecta como dono das tabelas, que ignora o RLS, e continua funcionando.

Revision ID: bd9b35b386b5
Revises: da5771f7069c
Create Date: 2026-11-28 21:40:00

"""

from collections.abc import Sequence

from alembic import op

revision: str = "bd9b35b386b5"
down_revision: str | Sequence[str] | None = "da5771f7069c"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABELAS = ("trilhas", "modulos", "desafios", "termos", "perfis", "liberacoes", "tentativas", "progresso")
PAPEIS_DO_SUPABASE = ("anon", "authenticated")


def _papeis_existentes() -> list[str]:
    nomes = ", ".join(f"'{p}'" for p in PAPEIS_DO_SUPABASE)
    linhas = op.get_bind().exec_driver_sql(f"select rolname from pg_roles where rolname in ({nomes})")
    return [r[0] for r in linhas]


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    papeis = _papeis_existentes()
    for t in TABELAS:
        op.execute(f"alter table {t} enable row level security")
        # Defesa extra: mesmo se alguém criar uma política por engano, sem permissão não há leitura.
        for p in papeis:
            op.execute(f"revoke all on table {t} from {p}")


def downgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for t in TABELAS:
        op.execute(f"alter table {t} disable row level security")
