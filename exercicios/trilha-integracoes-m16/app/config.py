"""Configuração, lida das variáveis de ambiente. Nenhum segredo fica no código."""

import os


def segredo_do_webhook() -> bytes:
    return os.environ["WEBHOOK_SEGREDO"].encode()


def url_do_frete() -> str:
    return os.environ.get("FRETE_URL", "https://frete.exemplo.com.br")


def chave_do_frete() -> str:
    return os.environ["FRETE_CHAVE"]
