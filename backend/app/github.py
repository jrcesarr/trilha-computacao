"""Conferência dos desafios de repositório pela API REST do GitHub (seção 5 da especificação).

O bixo cola o link do PR. A API confere, sem login no GitHub:
- que o PR foi aberto pela conta do GitHub com que ele entrou no site (não vale o PR de outro);
- que é no repositório do exercício (ou num repositório dele, criado a partir do modelo);
- as verificações que o desafio pede (`pr_aberto`, `nao_da_main`, `descricao_preenchida`,
  `ci_verde`, `protecao_main`, `aprovado_por_monitor`, e as regras da main: `main_exige_review`,
  `main_exige_ci` e `main_sem_force_push`).

As regras da main são lidas dos rulesets do repositório (Settings > Rules), que o GitHub mostra
para qualquer um num repositório público. As regras de proteção antigas (classic) não aparecem
sem ser administrador, então os desafios pedem ruleset.

Sem `GITHUB_TOKEN`, o GitHub aceita só 60 consultas por hora vindas do servidor inteiro.
"""

from __future__ import annotations

import re
from functools import lru_cache
from typing import Any

import httpx

from .config import config
from .correcao import RespostaInvalida, Resultado

RE_PR = re.compile(r"^https://github\.com/([\w.-]+)/([\w.-]+)/pull/(\d+)(?:[/?#].*)?$")
BRANCHES_PRINCIPAIS = {"main", "master"}
CONCLUSOES_OK = {"success", "neutral", "skipped"}
TAMANHO_MINIMO_DESCRICAO = 20


class GitHubIndisponivel(RuntimeError):
    """O GitHub não respondeu ou limitou as consultas. Não é culpa do bixo."""


class GitHub:
    def __init__(self, token: str | None, cliente: httpx.Client | None = None):
        cabecalhos = {"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}
        if token:
            cabecalhos["Authorization"] = f"Bearer {token}"
        self._http = cliente or httpx.Client(
            base_url="https://api.github.com", headers=cabecalhos, timeout=10
        )

    def _get(self, caminho: str) -> dict[str, Any] | None:
        try:
            r = self._http.get(caminho)
        except httpx.HTTPError as e:
            raise GitHubIndisponivel(str(e)) from e
        if r.status_code == 404:
            return None
        if r.status_code in (403, 429) or r.status_code >= 500:
            raise GitHubIndisponivel(f"GitHub respondeu {r.status_code}")
        r.raise_for_status()
        return r.json()

    def pr(self, dono: str, repo: str, numero: int) -> dict[str, Any] | None:
        return self._get(f"/repos/{dono}/{repo}/pulls/{numero}")

    def check_runs(self, dono: str, repo: str, sha: str) -> list[dict[str, Any]]:
        dados = self._get(f"/repos/{dono}/{repo}/commits/{sha}/check-runs?per_page=100")
        return dados["check_runs"] if dados else []

    def reviews(self, dono: str, repo: str, numero: int) -> list[dict[str, Any]]:
        return self._get(f"/repos/{dono}/{repo}/pulls/{numero}/reviews?per_page=100") or []

    def branch(self, dono: str, repo: str, nome: str) -> dict[str, Any] | None:
        return self._get(f"/repos/{dono}/{repo}/branches/{nome}")

    def regras(self, dono: str, repo: str, branch: str) -> list[dict[str, Any]]:
        """As regras ativas dos rulesets que valem para a branch."""
        dados = self._get(f"/repos/{dono}/{repo}/rules/branches/{branch}?per_page=100")
        return dados if isinstance(dados, list) else []


def _jobs(gabarito: dict[str, Any]) -> list[str]:
    job = gabarito.get("job_do_ci")
    if not job:
        return []
    return [job] if isinstance(job, str) else list(job)


def _ci_verde(runs: list[dict[str, Any]], jobs: list[str]) -> bool:
    # Um repositório com vários desafios tem um job por desafio: só o deste precisa passar.
    # Com uma lista, cada job dela precisa ter rodado, e todos passado.
    if jobs:
        runs = [r for r in runs if r.get("name") in jobs]
        if {r.get("name") for r in runs} != set(jobs):
            return False
    return bool(runs) and all(r["status"] == "completed" and r["conclusion"] in CONCLUSOES_OK for r in runs)


def _regras_da_main(regras: list[dict[str, Any]]) -> dict[str, bool]:
    tipos = {r.get("type"): r.get("parameters") or {} for r in regras}
    pr = tipos.get("pull_request")
    checks = tipos.get("required_status_checks")
    return {
        "main_exige_review": pr is not None and pr.get("required_approving_review_count", 0) >= 1,
        "main_exige_ci": checks is not None and bool(checks.get("required_status_checks")),
        "main_sem_force_push": "non_fast_forward" in tipos,
    }


@lru_cache
def github() -> GitHub:
    return GitHub(config().github_token)


def ler_link_do_pr(resposta: Any) -> tuple[str, str, int]:
    url = resposta.get("url", "").strip() if isinstance(resposta, dict) else ""
    m = RE_PR.match(url)
    if not m:
        raise RespostaInvalida("cole o link do PR, no formato https://github.com/dono/repositorio/pull/123")
    return m.group(1), m.group(2), int(m.group(3))


def _aprovado(reviews: list[dict[str, Any]], revisores: frozenset[str]) -> bool:
    """Se a última decisão de algum revisor foi aprovar. Os reviews vêm do mais antigo para o mais novo."""
    decisao: dict[str, str] = {}
    for r in reviews:
        login = ((r.get("user") or {}).get("login") or "").lower()
        # Um comentário solto não desfaz a aprovação, como no próprio GitHub.
        if login in revisores and r["state"] in ("APPROVED", "CHANGES_REQUESTED", "DISMISSED"):
            decisao[login] = r["state"]
    return "APPROVED" in decisao.values()


def verificar_repositorio(
    gabarito: dict[str, Any],
    resposta: Any,
    github_do_bixo: str,
    gh: GitHub,
    revisores: frozenset[str] = frozenset(),
) -> Resultado:
    """`revisores`: logins do GitHub (minúsculos) de monitores e TLs, para `aprovado_por_monitor`."""
    dono, repo, numero = ler_link_do_pr(resposta)
    pr = gh.pr(dono, repo, numero)
    if pr is None:
        raise RespostaInvalida("não achei esse PR. O repositório é público?")

    base = pr["base"]["repo"]
    autor = pr["user"]["login"]
    modelo = gabarito["repositorio_modelo"].lower()
    partes: dict[str, bool] = {
        "autor": bool(github_do_bixo) and autor.lower() == github_do_bixo.lower(),
        "repositorio": base["full_name"].lower() == modelo or base["owner"]["login"].lower() == autor.lower(),
    }

    regras: dict[str, bool] | None = None
    for v in gabarito["verificacoes"]:
        match v:
            case "pr_aberto":
                partes[v] = pr["state"] == "open" or bool(pr.get("merged_at"))
            case "nao_da_main":
                partes[v] = pr["head"]["ref"] not in BRANCHES_PRINCIPAIS
            case "descricao_preenchida":
                partes[v] = len((pr.get("body") or "").strip()) >= TAMANHO_MINIMO_DESCRICAO
            case "ci_verde":
                runs = gh.check_runs(base["owner"]["login"], base["name"], pr["head"]["sha"])
                partes[v] = _ci_verde(runs, _jobs(gabarito))
            case "aprovado_por_monitor":
                reviews = gh.reviews(dono, repo, numero)
                partes[v] = _aprovado(reviews, revisores)
            case "protecao_main":
                principal = gh.branch(
                    base["owner"]["login"], base["name"], base.get("default_branch", "main")
                )
                partes[v] = bool(principal and principal.get("protected"))
            case "main_exige_review" | "main_exige_ci" | "main_sem_force_push":
                if regras is None:
                    principal = base.get("default_branch", "main")
                    regras = _regras_da_main(gh.regras(base["owner"]["login"], base["name"], principal))
                partes[v] = regras[v]

    return Resultado(all(partes.values()), partes)
