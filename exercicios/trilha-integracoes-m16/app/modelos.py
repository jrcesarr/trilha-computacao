from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class Pedido(Base):
    __tablename__ = "pedidos"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(20), default="aguardando")


class EventoProcessado(Base):
    """Cada evento de webhook já tratado. O id é a chave primária: repetido, o banco recusa."""

    __tablename__ = "eventos_processados"

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
