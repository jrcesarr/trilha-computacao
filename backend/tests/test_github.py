"""Testes da conferência dos desafios de repositório, com o GitHub simulado."""

import httpx
import pytest

from app.correcao import RespostaInvalida
from app.github import GitHub, GitHubIndisponivel, ler_link_do_pr, verificar_repositorio

GABARITO = {
    "repositorio_modelo": "comp/trilha-git-m2",
    "verificacoes": ["pr_aberto", "nao_da_main", "descricao_preenchida", "ci_verde"],
}
URL = "https://github.com/comp/trilha-git-m2/pull/7"


def pr(**mudancas) -> dict:
    base = {
        "state": "open",
        "merged_at": None,
        "body": "Adiciona meu nome em turma.md. Para testar, abra o arquivo.",
        "user": {"login": "Ana"},
        "head": {"ref": "feat/ana", "sha": "abc123"},
        "base": {
            "repo": {
                "full_name": "comp/trilha-git-m2",
                "name": "trilha-git-m2",
                "owner": {"login": "comp"},
                "default_branch": "main",
            }
        },
    }
    if "head_ref" in mudancas:
        base["head"]["ref"] = mudancas.pop("head_ref")
    return base | mudancas


def github_falso(rotas: dict[str, httpx.Response]) -> GitHub:
    def responder(req: httpx.Request) -> httpx.Response:
        caminho = req.url.raw_path.decode()
        for prefixo, resposta in rotas.items():
            if caminho.startswith(prefixo):
                return resposta
        return httpx.Response(404, json={})

    return GitHub(
        None, httpx.Client(base_url="https://api.github.com", transport=httpx.MockTransport(responder))
    )


def ci(*conclusoes: str) -> httpx.Response:
    return httpx.Response(
        200, json={"check_runs": [{"status": "completed", "conclusion": c} for c in conclusoes]}
    )


def conferir(pr_json: dict, runs: httpx.Response | None = None, github_do_bixo: str = "ana"):
    gh = github_falso(
        {
            "/repos/comp/trilha-git-m2/pulls/7": httpx.Response(200, json=pr_json),
            "/repos/comp/trilha-git-m2/commits/abc123/check-runs": runs or ci("success"),
        }
    )
    return verificar_repositorio(GABARITO, {"url": URL}, github_do_bixo, gh)


def test_pr_certo():
    r = conferir(pr())
    assert r.correta
    assert r.partes == {
        "autor": True,
        "repositorio": True,
        "pr_aberto": True,
        "nao_da_main": True,
        "descricao_preenchida": True,
        "ci_verde": True,
    }


@pytest.mark.parametrize(
    ("mudanca", "parte"),
    [
        ({"user": {"login": "outra-pessoa"}}, "autor"),
        ({"head_ref": "main"}, "nao_da_main"),
        ({"body": "  "}, "descricao_preenchida"),
        ({"state": "closed"}, "pr_aberto"),
    ],
)
def test_cada_verificacao(mudanca, parte):
    r = conferir(pr(**mudanca))
    assert not r.correta
    assert r.partes[parte] is False


def test_pr_ja_aceito_vale():
    assert conferir(pr(state="closed", merged_at="2027-03-01T12:00:00Z")).correta


def test_ci_vermelho_ou_rodando():
    assert conferir(pr(), ci("success", "failure")).partes["ci_verde"] is False
    rodando = httpx.Response(200, json={"check_runs": [{"status": "in_progress", "conclusion": None}]})
    assert conferir(pr(), rodando).partes["ci_verde"] is False
    assert conferir(pr(), httpx.Response(200, json={"check_runs": []})).partes["ci_verde"] is False


def test_ci_so_do_job_do_desafio():
    runs = httpx.Response(
        200,
        json={
            "check_runs": [
                {"name": "D3 POST /tarefas", "status": "completed", "conclusion": "success"},
                {"name": "D4 GET /tarefas/{id}", "status": "completed", "conclusion": "failure"},
            ]
        },
    )
    gh = github_falso(
        {
            "/repos/comp/trilha-git-m2/pulls/7": httpx.Response(200, json=pr()),
            "/repos/comp/trilha-git-m2/commits/abc123/check-runs": runs,
        }
    )

    def com_job(job: str):
        resultado = verificar_repositorio(GABARITO | {"job_do_ci": job}, {"url": URL}, "ana", gh)
        return resultado.partes["ci_verde"]

    assert com_job("D3 POST /tarefas") is True
    assert com_job("D4 GET /tarefas/{id}") is False
    assert com_job("D5 não existe") is False  # sem o job, não dá para dizer que passou


def test_pr_de_outro_repositorio():
    outro = pr()
    outro["base"]["repo"] = {
        **outro["base"]["repo"],
        "full_name": "fulano/qualquer",
        "owner": {"login": "fulano"},
    }
    assert conferir(outro).partes["repositorio"] is False


@pytest.mark.parametrize(
    "url",
    [
        "",
        "github.com/comp/x/pull/1",
        "https://github.com/comp/x/issues/1",
        "https://gitlab.com/comp/x/pull/1",
    ],
)
def test_link_invalido(url):
    with pytest.raises(RespostaInvalida):
        ler_link_do_pr({"url": url})


def test_link_com_aba_do_pr():
    assert ler_link_do_pr({"url": "https://github.com/comp/x/pull/12/files"}) == ("comp", "x", 12)


def test_pr_que_nao_existe():
    with pytest.raises(RespostaInvalida, match="não achei"):
        verificar_repositorio(GABARITO, {"url": URL}, "ana", github_falso({}))


def test_github_limitando():
    gh = github_falso({"/repos/": httpx.Response(403, json={"message": "rate limit"})})
    with pytest.raises(GitHubIndisponivel):
        verificar_repositorio(GABARITO, {"url": URL}, "ana", gh)


def test_protecao_main():
    gabarito = {**GABARITO, "verificacoes": ["protecao_main"]}
    gh = github_falso(
        {
            "/repos/comp/trilha-git-m2/pulls/7": httpx.Response(200, json=pr()),
            "/repos/comp/trilha-git-m2/branches/main": httpx.Response(200, json={"protected": True}),
        }
    )
    assert verificar_repositorio(gabarito, {"url": URL}, "ana", gh).correta


def _conferir_aprovacao(reviews: list[dict], revisores: frozenset[str]):
    gabarito = {"repositorio_modelo": "comp/trilha-git-m2", "verificacoes": ["aprovado_por_monitor"]}
    gh = github_falso(
        {
            # O mais específico primeiro: /pulls/7 também é prefixo de /pulls/7/reviews.
            "/repos/comp/trilha-git-m2/pulls/7/reviews": httpx.Response(200, json=reviews),
            "/repos/comp/trilha-git-m2/pulls/7": httpx.Response(200, json=pr()),
        }
    )
    return verificar_repositorio(gabarito, {"url": URL}, "ana", gh, revisores)


def review(login: str, estado: str = "APPROVED") -> dict:
    return {"state": estado, "user": {"login": login}}


@pytest.mark.parametrize(
    "reviews",
    [
        [review("Bia")],
        [review("bia", "CHANGES_REQUESTED"), review("bia")],  # pediu mudanças e depois aprovou
        [review("bia"), review("bia", "COMMENTED")],  # comentar depois não desfaz a aprovação
    ],
)
def test_aprovado_por_monitor(reviews):
    assert _conferir_aprovacao(reviews, frozenset({"bia"})).partes["aprovado_por_monitor"]


@pytest.mark.parametrize(
    "reviews",
    [
        [],
        [review("caio")],  # aprovou, mas não é monitor
        [review("bia", "COMMENTED")],  # é monitor, mas só comentou
        [review("bia", "CHANGES_REQUESTED")],
        [review("bia"), review("bia", "CHANGES_REQUESTED")],  # aprovou e depois pediu mudanças
        [{"state": "APPROVED", "user": None}],  # conta apagada do GitHub
    ],
)
def test_sem_aprovacao_de_monitor(reviews):
    r = _conferir_aprovacao(reviews, frozenset({"bia"}))
    assert not r.correta
    assert r.partes["aprovado_por_monitor"] is False


def test_ci_com_lista_de_jobs():
    def runs(*jobs: tuple[str, str]) -> httpx.Response:
        return httpx.Response(
            200,
            json={"check_runs": [{"name": n, "status": "completed", "conclusion": c} for n, c in jobs]},
        )

    gabarito = GABARITO | {"job_do_ci": ["back", "front"]}

    def verde(resposta: httpx.Response) -> bool:
        gh = github_falso(
            {
                "/repos/comp/trilha-git-m2/pulls/7": httpx.Response(200, json=pr()),
                "/repos/comp/trilha-git-m2/commits/abc123/check-runs": resposta,
            }
        )
        return verificar_repositorio(gabarito, {"url": URL}, "ana", gh).partes["ci_verde"]

    assert verde(runs(("back", "success"), ("front", "success"), ("outro", "failure")))
    assert not verde(runs(("back", "success"), ("front", "failure")))
    # Faltar um dos jobs não vale: o CI precisa ter o back e o front.
    assert not verde(runs(("back", "success")))


def _conferir_regras(regras: list[dict]):
    gabarito = {
        **GABARITO,
        "verificacoes": ["main_exige_review", "main_exige_ci", "main_sem_force_push"],
    }
    gh = github_falso(
        {
            "/repos/comp/trilha-git-m2/pulls/7": httpx.Response(200, json=pr()),
            "/repos/comp/trilha-git-m2/rules/branches/main": httpx.Response(200, json=regras),
        }
    )
    return verificar_repositorio(gabarito, {"url": URL}, "ana", gh)


REGRAS_COMPLETAS = [
    {"type": "deletion"},
    {"type": "non_fast_forward"},
    {"type": "pull_request", "parameters": {"required_approving_review_count": 1}},
    {
        "type": "required_status_checks",
        "parameters": {"required_status_checks": [{"context": "back"}, {"context": "front"}]},
    },
]


def test_regras_da_main_completas():
    assert _conferir_regras(REGRAS_COMPLETAS).correta


def test_regras_da_main_incompletas():
    sem_review = [
        r if r["type"] != "pull_request" else {**r, "parameters": {"required_approving_review_count": 0}}
        for r in REGRAS_COMPLETAS
    ]
    partes = _conferir_regras(sem_review).partes
    assert partes["main_exige_review"] is False
    assert partes["main_exige_ci"] is True

    so_pr = [{"type": "pull_request", "parameters": {"required_approving_review_count": 1}}]
    partes = _conferir_regras(so_pr).partes
    assert partes["main_exige_review"] is True
    assert partes["main_exige_ci"] is False
    assert partes["main_sem_force_push"] is False

    # Sem nenhum ruleset, o GitHub responde uma lista vazia.
    assert not any(_conferir_regras([]).partes[v] for v in ("main_exige_review", "main_exige_ci"))
