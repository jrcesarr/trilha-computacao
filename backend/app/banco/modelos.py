"""Tabelas do banco (seção 10 da especificação do conteúdo).

As tabelas de conteúdo (trilhas, módulos, desafios, termos) são uma cópia de `content/`,
sincronizada no deploy. As outras guardam o estado: perfis, liberações, tentativas e progresso.
"""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def agora() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    type_annotation_map = {dict[str, Any]: JSON, list[Any]: JSON}


# ---------- Conteúdo (cópia de content/) ----------


class Trilha(Base):
    __tablename__ = "trilhas"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    nome: Mapped[str] = mapped_column(String(120))
    descricao: Mapped[str] = mapped_column(Text)
    ordem_modulos: Mapped[list[Any]] = mapped_column(default=list)


class Modulo(Base):
    __tablename__ = "modulos"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    trilha_id: Mapped[str] = mapped_column(ForeignKey("trilhas.id"), index=True)
    titulo: Mapped[str] = mapped_column(String(160))
    ordem: Mapped[int] = mapped_column(Integer)
    semana: Mapped[str] = mapped_column(String(40))
    duracao_min: Mapped[int] = mapped_column(Integer)
    termos: Mapped[list[Any]] = mapped_column(default=list)
    texto: Mapped[str] = mapped_column(Text)


class Desafio(Base):
    __tablename__ = "desafios"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    modulo_id: Mapped[str] = mapped_column(ForeignKey("modulos.id"), index=True)
    tipo: Mapped[str] = mapped_column(String(40))
    ordem: Mapped[int] = mapped_column(Integer)
    obrigatorio: Mapped[bool] = mapped_column(Boolean, default=True)
    dados: Mapped[dict[str, Any]] = mapped_column()
    """O YAML inteiro do desafio, incluindo o gabarito. Nunca vai para o front como está."""


class Termo(Base):
    __tablename__ = "termos"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    dados: Mapped[dict[str, Any]] = mapped_column()


# ---------- Estado ----------


class Perfil(Base):
    __tablename__ = "perfis"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    """O `sub` do JWT do Supabase Auth."""
    nome: Mapped[str] = mapped_column(String(120), default="")
    github: Mapped[str] = mapped_column(String(60), default="")
    papel: Mapped[str] = mapped_column(String(10), default="bixo")
    """bixo, monitor ou tl."""
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)


class Liberacao(Base):
    __tablename__ = "liberacoes"

    modulo_id: Mapped[str] = mapped_column(ForeignKey("modulos.id"), primary_key=True)
    liberado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    """Data a partir da qual o módulo abre. Vazio quer dizer oculto."""
    alterado_por: Mapped[str] = mapped_column(ForeignKey("perfis.id"))
    alterado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)


class Tentativa(Base):
    __tablename__ = "tentativas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    usuario_id: Mapped[str] = mapped_column(ForeignKey("perfis.id"), index=True)
    desafio_id: Mapped[str] = mapped_column(ForeignKey("desafios.id"), index=True)
    resposta: Mapped[dict[str, Any]] = mapped_column()
    correta: Mapped[bool] = mapped_column(Boolean)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)


class Progresso(Base):
    __tablename__ = "progresso"
    __table_args__ = (UniqueConstraint("usuario_id", "desafio_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    usuario_id: Mapped[str] = mapped_column(ForeignKey("perfis.id"), index=True)
    desafio_id: Mapped[str] = mapped_column(ForeignKey("desafios.id"), index=True)
    concluido_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)
    usou_dica: Mapped[bool] = mapped_column(Boolean, default=False)


class DicaAberta(Base):
    """Quem abriu a dica de qual desafio. Vira `usou_dica` no progresso quando o desafio é concluído."""

    __tablename__ = "dicas_abertas"
    __table_args__ = (UniqueConstraint("usuario_id", "desafio_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    usuario_id: Mapped[str] = mapped_column(ForeignKey("perfis.id"), index=True)
    desafio_id: Mapped[str] = mapped_column(ForeignKey("desafios.id"), index=True)
    aberta_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)
