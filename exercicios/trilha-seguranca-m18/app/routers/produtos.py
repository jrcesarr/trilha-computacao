import re
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import HTMLResponse
from jinja2 import Environment, FileSystemLoader
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from .. import codigos
from ..auth import UsuarioAtual
from ..db import sessao
from ..modelos import Comentario, Produto, Usuario

router = APIRouter(prefix="/produtos", tags=["produtos"])

Db = Annotated[Session, Depends(sessao)]

_templates = Environment(loader=FileSystemLoader(Path(__file__).resolve().parents[2] / "templates"))


@router.get("")
def buscar(db: Db, busca: str = "") -> list[dict]:
    """Os produtos à venda (os ativos) cujo nome tem o texto buscado."""
    sql = f"SELECT id, nome, descricao FROM produtos WHERE ativo = 1 AND nome LIKE '%{busca}%' ORDER BY id"
    return [dict(linha._mapping) for linha in db.execute(text(sql))]


@router.get("/{produto_id}/pagina", response_class=HTMLResponse)
def pagina(produto_id: int, db: Db) -> str:
    """A página do produto, com os comentários. Abra no navegador."""
    produto = db.get(Produto, produto_id)
    if produto is None or not produto.ativo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="produto não encontrado")
    comentarios = db.execute(
        select(Usuario.nome, Comentario.texto)
        .join(Usuario, Usuario.id == Comentario.autor_id)
        .where(Comentario.produto_id == produto_id)
        .order_by(Comentario.id)
    ).all()
    return _templates.get_template("produto.html").render(produto=produto, comentarios=comentarios)


class NovoComentario(BaseModel):
    texto: str


# Só o ambiente de exercício faz isto: avisa quando um comentário rodaria script no navegador.
_RODARIA_SCRIPT = re.compile(r"<\s*script|<[^>]+\son\w+\s*=|javascript:", re.IGNORECASE)


@router.post("/{produto_id}/comentarios", status_code=status.HTTP_201_CREATED)
def comentar(produto_id: int, dados: NovoComentario, usuario: UsuarioAtual, db: Db) -> dict[str, str]:
    produto = db.get(Produto, produto_id)
    if produto is None or not produto.ativo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="produto não encontrado")
    db.add(Comentario(produto_id=produto_id, autor_id=usuario.id, texto=dados.texto))
    db.commit()
    resposta = {"mensagem": "comentário publicado"}
    if _RODARIA_SCRIPT.search(dados.texto):
        resposta["aviso_do_exercicio"] = (
            "Este comentário roda script no navegador de quem abrir a página do produto. "
            f"Código do D3: {codigos.codigos['xss']}"
        )
    return resposta
