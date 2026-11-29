"""Configuração do app."""

import os

GITHUB = os.environ.get("GITHUB", "")
API_TRILHA = os.environ.get("API_TRILHA", "").rstrip("/")

# Chave das rotas de administração.
ADMIN_API_KEY = "k7Q2v9Rx4m8T3b6W1n5Y0c2H"
