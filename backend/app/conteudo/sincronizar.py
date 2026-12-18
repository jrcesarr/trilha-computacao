"""Copia o conteúdo validado de `content/` para as tabelas de conteúdo do banco.

Roda no deploy, depois das migrações: `uv run sincronizar-conteudo`.
Só escreve se o conteúdo inteiro for válido. Linhas que sumiram de `content/`
não são apagadas, porque tentativas e progresso podem apontar para elas:
o comando só avisa, e a remoção fica para uma migração pensada.
"""

from __future__ import annotations

import sys
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.banco import modelos as db

from .carregar import Conteudo, carregar, nomes_dos_testes
from .modelos import EditorCodigo


@dataclass
class Resumo:
    gravados: dict[str, int] = field(default_factory=dict)
    orfaos: list[str] = field(default_factory=list)


def ordem_do_desafio(desafio_id: str) -> int:
    """`nucleo.M01.D12` -> 12. Ordena por número, não pelo nome do arquivo (D10 vem depois de D9)."""
    return int(desafio_id.rsplit(".D", 1)[1])


def dados_do_desafio(d, pasta_desafios: Path) -> dict:
    """O JSON do arquivo, com o conteúdo do exemplo da dica junto (o arquivo não existe no servidor)."""
    dados = d.model_dump(mode="json")
    if d.dica and d.dica.arquivo:
        dados["dica"]["conteudo"] = (pasta_desafios / d.dica.arquivo).read_text(encoding="utf-8")
    if isinstance(d, EditorCodigo):
        testes = (pasta_desafios / d.testes).read_text(encoding="utf-8")
        dados["codigo_inicial"] = (pasta_desafios / d.inicial).read_text(encoding="utf-8")
        dados["codigo_testes"] = testes
        dados["nomes_testes"] = nomes_dos_testes(testes)
        dados["codigo_pagina"] = (pasta_desafios / d.pagina).read_text(encoding="utf-8") if d.pagina else None
    return dados


def sincronizar(conteudo: Conteudo, sessao: Session) -> Resumo:
    if not conteudo.ok:
        raise ValueError(f"conteúdo inválido ({len(conteudo.erros)} erro(s)); rode validar-conteudo")

    resumo = Resumo()

    for t in conteudo.trilhas.values():
        sessao.merge(db.Trilha(id=t.id, nome=t.nome, descricao=t.descricao, ordem_modulos=list(t.modulos)))
    resumo.gravados["trilhas"] = len(conteudo.trilhas)
    sessao.flush()  # sem relationship() no ORM, a ordem das chaves estrangeiras é garantida aqui

    n_desafios = 0
    for m in conteudo.modulos.values():
        cab = m.cabecalho
        sessao.merge(
            db.Modulo(
                id=cab.id,
                trilha_id=cab.trilha,
                titulo=cab.titulo,
                ordem=cab.ordem,
                semana=cab.semana,
                duracao_min=cab.duracao_min,
                termos=list(cab.termos),
                texto=m.texto,
            )
        )
    sessao.flush()

    for m in conteudo.modulos.values():
        for d in m.desafios:
            sessao.merge(
                db.Desafio(
                    id=d.id,
                    modulo_id=m.cabecalho.id,
                    tipo=d.tipo,
                    ordem=ordem_do_desafio(d.id),
                    obrigatorio=d.obrigatorio,
                    dados=dados_do_desafio(d, m.pasta / "desafios"),
                )
            )
            n_desafios += 1
    resumo.gravados["modulos"] = len(conteudo.modulos)
    resumo.gravados["desafios"] = n_desafios

    for t in conteudo.termos.values():
        sessao.merge(db.Termo(id=t.id, dados=t.model_dump(mode="json")))
    resumo.gravados["termos"] = len(conteudo.termos)

    ids_desafios = {d.id for m in conteudo.modulos.values() for d in m.desafios}
    checagens = [
        ("trilha", db.Trilha, set(conteudo.trilhas)),
        ("módulo", db.Modulo, set(conteudo.modulos)),
        ("desafio", db.Desafio, ids_desafios),
        ("termo", db.Termo, set(conteudo.termos)),
    ]
    for nome, tabela, ids in checagens:
        no_banco = set(sessao.scalars(select(tabela.id)))
        resumo.orfaos += [f"{nome} {i}" for i in sorted(no_banco - ids)]

    sessao.flush()
    return resumo


def main() -> int:
    from app.banco.sessao import FabricaSessao
    from app.config import config

    raiz = Path(sys.argv[1]) if len(sys.argv) > 1 else config().pasta_conteudo
    conteudo = carregar(raiz)
    if not conteudo.ok:
        print(f"{len(conteudo.erros)} erro(s) em {raiz}; nada foi gravado:")
        for e in conteudo.erros:
            print(f"  - {e}")
        return 1
    with FabricaSessao.begin() as sessao:
        resumo = sincronizar(conteudo, sessao)
    gravados = ", ".join(f"{n} {k}" for k, n in resumo.gravados.items())
    print(f"Sincronizado: {gravados}.")
    if resumo.orfaos:
        print("No banco, mas não em content/ (não apagados):")
        for o in resumo.orfaos:
            print(f"  - {o}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
