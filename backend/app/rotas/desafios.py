from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import Usuario
from ..banco import modelos as db
from ..banco.sessao import sessao
from ..codigos import SemSegredo, conferir_codigo
from ..config import config
from ..correcao import RespostaInvalida, TipoNaoCorrigidoNoServidor, corrigir
from ..github import GitHub, GitHubIndisponivel, github, verificar_repositorio
from ..grafo import Estado
from .consultas import concluidos_do_usuario, exigir_liberado
from .modulos import mapa_do_modulo

router = APIRouter(tags=["desafios"])


class TentativaEntrada(BaseModel):
    resposta: Any


class TentativaSaida(BaseModel):
    correta: bool
    partes: dict[str, bool]
    explicacao_pos: str | None
    estados: dict[str, Estado]
    """Estado novo de cada desafio do módulo, para o mapa atualizar sem outra requisição."""
    modulo_concluido: bool


def _revisores(db_: Session, verificacoes: list[str]) -> frozenset[str]:
    """Quem pode aprovar o PR do bixo: monitores e TLs, pelo usuário do GitHub."""
    if "aprovado_por_monitor" not in verificacoes:
        return frozenset()
    logins = db_.scalars(
        select(db.Perfil.github).where(db.Perfil.papel.in_(("monitor", "tl")), db.Perfil.github != "")
    )
    return frozenset(g.lower() for g in logins)


@router.post("/desafios/{desafio_id}/tentativas", response_model=TentativaSaida)
def enviar_tentativa(
    desafio_id: str,
    entrada: TentativaEntrada,
    usuario: Usuario,
    db_: Annotated[Session, Depends(sessao)],
    gh: Annotated[GitHub, Depends(github)],
):
    d = db_.get(db.Desafio, desafio_id)
    if d is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="desafio não encontrado")
    liberado = exigir_liberado(db_, usuario, d.modulo_id)
    if not liberado:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="o módulo ainda não foi liberado para a turma")

    concluidos = concluidos_do_usuario(db_, usuario.id)
    faltando = [dep for dep in d.dados.get("depende_de", []) if dep not in concluidos]
    if faltando:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"mensagem": "conclua os desafios anteriores", "faltando": faltando},
        )

    try:
        if d.tipo == "repositorio":
            resultado = verificar_repositorio(
                d.dados, entrada.resposta, usuario.github, gh, _revisores(db_, d.dados["verificacoes"])
            )
        elif d.tipo == "codigo_verificacao":
            resultado = conferir_codigo(d.dados, entrada.resposta, usuario.github, config().segredo_codigos)
        else:
            resultado = corrigir(d.tipo, d.dados, entrada.resposta)
    except RespostaInvalida as e:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, detail=f"resposta inválida: {e}") from e
    except GitHubIndisponivel as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="o GitHub não respondeu agora; tente de novo em instantes",
        ) from e
    except SemSegredo as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, detail="a conferência de códigos está indisponível agora"
        ) from e
    except TipoNaoCorrigidoNoServidor as e:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, detail="este tipo de desafio não é corrigido por aqui"
        ) from e

    db_.add(
        db.Tentativa(
            usuario_id=usuario.id, desafio_id=d.id, resposta=entrada.resposta, correta=resultado.correta
        )
    )
    ja_tinha = db_.scalar(
        select(db.Progresso).where(db.Progresso.usuario_id == usuario.id, db.Progresso.desafio_id == d.id)
    )
    if resultado.correta and ja_tinha is None:
        abriu_dica = db_.scalar(
            select(db.DicaAberta.id).where(
                db.DicaAberta.usuario_id == usuario.id, db.DicaAberta.desafio_id == d.id
            )
        )
        db_.add(db.Progresso(usuario_id=usuario.id, desafio_id=d.id, usou_dica=abriu_dica is not None))
    db_.commit()

    mapa, concluido = mapa_do_modulo(db_, usuario, d.modulo_id, liberado)
    return TentativaSaida(
        correta=resultado.correta,
        partes=resultado.partes,
        explicacao_pos=d.dados.get("explicacao_pos") if resultado.correta else None,
        estados={item.desafio["id"]: item.estado for item in mapa},
        modulo_concluido=concluido,
    )


class ArquivoDica(BaseModel):
    nome: str
    conteudo: str


class DicaSaida(BaseModel):
    texto: str
    arquivo: ArquivoDica | None


@router.post("/desafios/{desafio_id}/dica", response_model=DicaSaida)
def abrir_dica(desafio_id: str, usuario: Usuario, db_: Annotated[Session, Depends(sessao)]):
    """Mostra a dica e registra que a pessoa abriu. O TL vê quantos precisaram dela em cada desafio."""
    d = db_.get(db.Desafio, desafio_id)
    if d is None or not d.dados.get("dica"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="este desafio não tem dica")
    exigir_liberado(db_, usuario, d.modulo_id)

    ja_abriu = db_.scalar(
        select(db.DicaAberta.id).where(
            db.DicaAberta.usuario_id == usuario.id, db.DicaAberta.desafio_id == d.id
        )
    )
    if ja_abriu is None:
        db_.add(db.DicaAberta(usuario_id=usuario.id, desafio_id=d.id))
        db_.commit()

    dica = d.dados["dica"]
    arquivo = (
        ArquivoDica(nome=dica["arquivo"].rsplit("/", 1)[-1], conteudo=dica.get("conteudo", ""))
        if dica.get("arquivo")
        else None
    )
    return DicaSaida(texto=dica["texto"], arquivo=arquivo)
