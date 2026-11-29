"""Os dados com que o app sobe. Você entra como `voce`, com o PIN 2468."""

import hashlib
from pathlib import Path

from sqlalchemy.orm import Session

from .modelos import Pedido, Produto, Usuario

PASTA_DE_DADOS = Path("dados")


def pin_da_bia(codigo: str) -> str:
    """4 dígitos que ninguém te conta. Dá para descobrir, se o login deixar tentar à vontade."""
    return f"{int(hashlib.sha256(codigo.encode()).hexdigest(), 16) % 9000 + 1000}"


def semear(db: Session, codigos: dict[str, str]) -> None:
    voce = Usuario(id=1, login="voce", nome="Você", pin="2468", bio="Bixo da Comp.")
    bia = Usuario(
        id=2,
        login="bia",
        nome="Bia",
        pin=pin_da_bia(codigos["forca_bruta"]),
        bio=f"Nada de interessante aqui. Código do D3: {codigos['forca_bruta']}",
    )
    db.add_all([voce, bia])
    db.add_all(
        [
            Pedido(id=1, dono_id=1, descricao="Caneca da Comp", total_centavos=3500),
            Pedido(
                id=2,
                dono_id=2,
                descricao="Moletom da Comp",
                total_centavos=12900,
                observacao=f"Entregar na portaria. Código do D3: {codigos['idor']}",
            ),
            Pedido(id=3, dono_id=1, descricao="Adesivos", total_centavos=1000),
        ]
    )
    db.add_all(
        [
            Produto(id=1, nome="Caneca da Comp", descricao="Caneca branca, 300 ml."),
            Produto(id=2, nome="Moletom da Comp", descricao="Moletom cinza com capuz."),
            Produto(id=3, nome="Adesivos", descricao="Cartela com 10 adesivos."),
            Produto(
                id=4,
                nome="Protótipo do novo moletom",
                descricao=f"Ainda não lançado. Código do D3: {codigos['injecao_sql']}",
                ativo=False,
            ),
        ]
    )
    db.commit()


def escrever_config_do_servidor(codigos: dict[str, str]) -> None:
    """Um arquivo de configuração do servidor, que nenhum usuário deveria conseguir ler."""
    PASTA_DE_DADOS.mkdir(exist_ok=True)
    (PASTA_DE_DADOS / "servidor.env").write_text(
        f"MODO=desenvolvimento\nCODIGO_DO_D3={codigos['dependencia']}\n", encoding="utf-8"
    )
