"""Painel do TL (seção 8): liberar, agendar ou fechar módulos e ver onde a turma trava.

Gerentes e diretor também abrem o painel, só para ver. Liberar, agendar e fechar continuam só com o TL.
"""

from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import PAPEIS_DO_PAINEL, exigir_papel
from ..banco import modelos as db
from ..banco.sessao import sessao
from ..grafo import SituacaoModulo, com_fuso, situacao_modulo
from .consultas import agora, modulo_ou_404, situacoes

router = APIRouter(prefix="/tl", tags=["tl"])
SoTL = Annotated[db.Perfil, Depends(exigir_papel("tl"))]
VePainel = Annotated[db.Perfil, Depends(exigir_papel(*PAPEIS_DO_PAINEL))]


class EstatisticaDesafio(BaseModel):
    id: str
    titulo: str | None
    obrigatorio: bool
    tentaram: int
    concluiram: int
    media_tentativas: float
    """Média de tentativas, até o primeiro acerto, de quem tentou.
    Acima de 3 costuma indicar onde a turma trava."""
    usaram_dica: int


class ModuloTL(BaseModel):
    id: str
    titulo: str
    situacao: SituacaoModulo
    liberado_em: datetime | None
    concluiram: int
    """Bixos com todos os desafios obrigatórios do módulo concluídos."""
    desafios: list[EstatisticaDesafio]


class Turma(BaseModel):
    bixos: int
    monitores: int


# As estatísticas contam só bixos: TL e monitor testando o módulo não entram na conta.
_so_bixos = select(db.Perfil.id).where(db.Perfil.papel == "bixo")


@router.get("/turma", response_model=Turma)
def turma(_: VePainel, db_: Annotated[Session, Depends(sessao)]):
    contagem = dict(db_.execute(select(db.Perfil.papel, func.count()).group_by(db.Perfil.papel)).all())
    return Turma(bixos=contagem.get("bixo", 0), monitores=contagem.get("monitor", 0))


@router.get("/modulos", response_model=list[ModuloTL])
def modulos_tl(_: VePainel, db_: Annotated[Session, Depends(sessao)]):
    # Reenvios depois do primeiro acerto não entram: não indicam que alguém travou.
    totais: dict[str, int] = {}
    quem_tentou: dict[str, set[str]] = {}
    acertaram: set[tuple[str, str]] = set()
    for usuario_id, desafio_id, correta in db_.execute(
        select(db.Tentativa.usuario_id, db.Tentativa.desafio_id, db.Tentativa.correta)
        .where(db.Tentativa.usuario_id.in_(_so_bixos))
        .order_by(db.Tentativa.id)
    ):
        if (usuario_id, desafio_id) in acertaram:
            continue
        totais[desafio_id] = totais.get(desafio_id, 0) + 1
        quem_tentou.setdefault(desafio_id, set()).add(usuario_id)
        if correta:
            acertaram.add((usuario_id, desafio_id))
    concluidos: dict[str, set[str]] = {}
    dicas: dict[str, int] = {}
    for usuario_id, desafio_id, usou_dica in db_.execute(
        select(db.Progresso.usuario_id, db.Progresso.desafio_id, db.Progresso.usou_dica).where(
            db.Progresso.usuario_id.in_(_so_bixos)
        )
    ):
        concluidos.setdefault(desafio_id, set()).add(usuario_id)
        dicas[desafio_id] = dicas.get(desafio_id, 0) + int(usou_dica)

    sit = situacoes(db_)
    desafios: dict[str, list[EstatisticaDesafio]] = {}
    obrigatorios: dict[str, list[str]] = {}
    for d in db_.scalars(select(db.Desafio).order_by(db.Desafio.ordem)):
        total, pessoas = totais.get(d.id, 0), len(quem_tentou.get(d.id, ()))
        desafios.setdefault(d.modulo_id, []).append(
            EstatisticaDesafio(
                id=d.id,
                titulo=d.dados.get("titulo"),
                obrigatorio=d.obrigatorio,
                tentaram=pessoas,
                concluiram=len(concluidos.get(d.id, ())),
                media_tentativas=round(total / pessoas, 2) if pessoas else 0,
                usaram_dica=dicas.get(d.id, 0),
            )
        )
        if d.obrigatorio:
            obrigatorios.setdefault(d.modulo_id, []).append(d.id)

    saida = []
    for m in db_.scalars(select(db.Modulo).order_by(db.Modulo.trilha_id, db.Modulo.ordem)):
        situacao, liberado_em = sit.get(m.id, ("fechado", None))
        obr = obrigatorios.get(m.id, [])
        fizeram_tudo = set.intersection(*(concluidos.get(d, set()) for d in obr)) if obr else set()
        saida.append(
            ModuloTL(
                id=m.id,
                titulo=m.titulo,
                situacao=situacao,
                liberado_em=com_fuso(liberado_em),
                concluiram=len(fizeram_tudo),
                desafios=desafios.get(m.id, []),
            )
        )
    return saida


class LiberacaoEntrada(BaseModel):
    liberado_em: datetime | Literal["agora"] | None
    """`"agora"` (pelo relógio do servidor) ou data passada: liberar. Futuro: agendar. `null`: fechar."""


@router.put("/liberacoes/{modulo_id}", response_model=ModuloTL)
def definir_liberacao(
    modulo_id: str, entrada: LiberacaoEntrada, tl: SoTL, db_: Annotated[Session, Depends(sessao)]
):
    m = modulo_ou_404(db_, modulo_id)
    lib = db_.get(db.Liberacao, m.id) or db.Liberacao(modulo_id=m.id)
    momento = agora()
    novo = momento if entrada.liberado_em == "agora" else com_fuso(entrada.liberado_em)
    # Agendar um módulo já liberado tiraria o acesso da turma sem passar pela confirmação de fechar.
    if novo is not None and novo > momento and situacao_modulo(lib.liberado_em, momento) == "liberado":
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail="o módulo já está liberado; feche antes de agendar"
        )
    lib.liberado_em = novo
    lib.alterado_por = tl.id
    lib.alterado_em = agora()
    db_.add(lib)
    db_.commit()
    return next(x for x in modulos_tl(tl, db_) if x.id == m.id)
