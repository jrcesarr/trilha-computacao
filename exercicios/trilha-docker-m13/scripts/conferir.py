"""Confere o Compose do D5, com ele já rodando (docker compose up -d --build).

    python3 scripts/conferir.py

Usa só a biblioteca padrão do Python, para rodar em qualquer máquina e no CI.
"""

import json
import subprocess
import sys
import time
import urllib.error
import urllib.request

problemas: list[str] = []


def pedir(url: str) -> tuple[int, str]:
    try:
        with urllib.request.urlopen(url, timeout=5) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
    except OSError:
        return 0, ""


def esperar_api() -> tuple[int, str]:
    status, corpo = 0, ""
    for _ in range(60):
        status, corpo = pedir("http://localhost:8000/health")
        if status == 200:
            break
        time.sleep(2)
    return status, corpo


def compose_config() -> dict:
    saida = subprocess.run(
        ["docker", "compose", "config", "--format", "json"], capture_output=True, text=True, check=True
    )
    return json.loads(saida.stdout)


status, corpo = esperar_api()
if status != 200:
    problemas.append(f"GET localhost:8000/health não deu 200 em 2 minutos (veio {status or 'sem resposta'}).")
else:
    print("ok: /health responde 200, e a API fala com o banco")
    status, corpo = pedir("http://localhost:8000/itens")
    if status != 200:
        problemas.append(f"GET /itens deu {status}: as migrations rodaram antes de a API subir? {corpo[:200]}")
    else:
        print("ok: /itens responde 200, então as tabelas existem")

status, corpo = pedir("http://localhost:8080/")
if status != 200 or "Catálogo da Trilha" not in corpo:
    problemas.append("O front (serviço web) não respondeu em localhost:8080 com a página de web/index.html.")
else:
    print("ok: o front responde em localhost:8080")

servicos = compose_config().get("services", {})
for nome in ("api", "db", "web"):
    if nome not in servicos:
        problemas.append(f"O compose.yaml precisa de um serviço chamado {nome}.")
if servicos.get("db", {}).get("ports"):
    problemas.append("O serviço db não pode publicar portas: só a API fala com o banco, pela rede interna.")
else:
    print("ok: o banco não está exposto para fora")
if not any(v.get("target") == "/var/lib/postgresql/data" for v in servicos.get("db", {}).get("volumes", [])):
    problemas.append("O serviço db precisa de um volume em /var/lib/postgresql/data, para os dados não sumirem.")
else:
    print("ok: os dados do banco ficam num volume")

procura = subprocess.run(
    ["docker", "compose", "exec", "-T", "api", "sh", "-c", "find / -xdev -name .env -type f 2>/dev/null"],
    capture_output=True,
    text=True,
)
if procura.stdout.strip():
    problemas.append(f"A imagem da API tem um .env dentro ({procura.stdout.split()[0]}). Use o .dockerignore.")
else:
    print("ok: nenhum .env dentro da imagem")

if problemas:
    print("\nFalta arrumar:")
    for p in problemas:
        print(f"- {p}")
    sys.exit(1)
print("\nTudo certo.")
