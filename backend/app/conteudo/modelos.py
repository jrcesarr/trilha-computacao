"""Modelos Pydantic do formato do conteúdo (especificação v1, 28/11/2026).

Cada arquivo de `content/` é lido e validado por um destes modelos.
Um erro aqui faz o CI falhar no PR, antes de qualquer coisa ir para o ar.
"""

from __future__ import annotations

import re
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

ID_TRILHA = r"^[a-z][a-z0-9_]*$"
ID_MODULO = r"^[a-z][a-z0-9_]*\.(M\d{2}|E\d+)$"
ID_DESAFIO = r"^[a-z][a-z0-9_]*\.(M\d{2}|E\d+)\.D\d+$"


class Base(BaseModel):
    # Campo desconhecido é erro: pega erro de digitação no YAML.
    model_config = ConfigDict(extra="forbid")


# ---------- Trilha, módulo e dicionário ----------


class Trilha(Base):
    id: Annotated[str, Field(pattern=ID_TRILHA)]
    nome: str
    descricao: str
    modulos: list[Annotated[str, Field(pattern=ID_MODULO)]] = Field(
        description="Ordem sugerida dos módulos (não é cadeado)."
    )


class CabecalhoModulo(Base):
    id: Annotated[str, Field(pattern=ID_MODULO)]
    titulo: str
    trilha: Annotated[str, Field(pattern=ID_TRILHA)]
    ordem: int
    semana: str
    duracao_min: Annotated[int, Field(gt=0)]
    termos: list[str] = []

    @model_validator(mode="after")
    def _trilha_bate_com_id(self) -> CabecalhoModulo:
        if self.id.split(".")[0] != self.trilha:
            raise ValueError(f"o id {self.id} não começa com a trilha {self.trilha}")
        return self


class ConfundeCom(Base):
    termo: str
    diferenca: str


class Termo(Base):
    id: Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9_\-]*$")]
    termo: str
    frase: str
    analogia: str
    confunde_com: list[ConfundeCom] = []
    modulo: Annotated[str, Field(pattern=ID_MODULO)]


# ---------- Desafios: campos comuns ----------


class Dica(Base):
    texto: str
    arquivo: str | None = None


class DesafioBase(Base):
    id: Annotated[str, Field(pattern=ID_DESAFIO)]
    titulo: str | None = None
    obrigatorio: bool = True
    dificuldade: Literal["facil", "media", "dificil"] = "facil"
    depende_de: list[Annotated[str, Field(pattern=ID_DESAFIO)]] = []
    enunciado: str
    dica: Dica | None = None
    explicacao_pos: str | None = None


class Alternativa(Base):
    id: str
    texto: str


class MultiplaEscolhaCampos(Base):
    """Campos de múltipla escolha, reaproveitados por encontre_problema e critique_resposta."""

    multiplas: bool = False
    alternativas: list[Alternativa]
    corretas: list[str]

    @model_validator(mode="after")
    def _confere_alternativas(self):
        ids = [a.id for a in self.alternativas]
        if len(ids) != len(set(ids)):
            raise ValueError("há alternativas com o mesmo id")
        if len(ids) < 2:
            raise ValueError("são precisas pelo menos 2 alternativas")
        faltando = set(self.corretas) - set(ids)
        if faltando:
            raise ValueError(f"corretas citam alternativas que não existem: {sorted(faltando)}")
        if not self.corretas:
            raise ValueError("corretas não pode ser vazia")
        if not self.multiplas and len(self.corretas) != 1:
            raise ValueError("com multiplas: false, corretas deve ter exatamente 1 item")
        return self


# ---------- Tipos de desafio (seção 5 da especificação) ----------


class MultiplaEscolha(DesafioBase, MultiplaEscolhaCampos):
    tipo: Literal["multipla_escolha"]
    minimo_corretas: Annotated[int, Field(ge=1)] | None = Field(
        default=None,
        description=(
            "Com multiplas: quantas das corretas bastam (ex.: 3 de 5). Marcar uma errada nunca vale."
            " Sem isto, todas as corretas."
        ),
    )

    @model_validator(mode="after")
    def _minimo_com_multiplas(self) -> MultiplaEscolha:
        if self.minimo_corretas is not None:
            if not self.multiplas:
                raise ValueError("minimo_corretas só vale com multiplas: true")
            if self.minimo_corretas > len(self.corretas):
                raise ValueError("minimo_corretas é maior que o número de corretas")
        return self


class Bloco(Base):
    id: str
    texto: str


class Ordenar(DesafioBase):
    tipo: Literal["ordenar"]
    blocos: list[Bloco]
    ordens_validas: list[list[str]]

    @model_validator(mode="after")
    def _confere_ordens(self) -> Ordenar:
        ids = [b.id for b in self.blocos]
        if len(ids) != len(set(ids)):
            raise ValueError("há blocos com o mesmo id")
        if not self.ordens_validas:
            raise ValueError("ordens_validas não pode ser vazia")
        for ordem in self.ordens_validas:
            if sorted(ordem) != sorted(ids):
                raise ValueError(f"a ordem {ordem} não usa cada bloco exatamente uma vez")
        return self


class Par(Base):
    esquerda: str
    direita: str


class Associar(DesafioBase):
    tipo: Literal["associar"]
    pares: list[Par]
    direita_repete: bool = Field(
        default=False,
        description="Classificar: várias da esquerda podem ter a mesma resposta (ex.: revert ou reset).",
    )
    minimo_certos: Annotated[int, Field(ge=1)] | None = Field(
        default=None, description="Quantos pares certos bastam (ex.: 7 de 8). Sem isto, todos."
    )

    @model_validator(mode="after")
    def _confere_pares(self) -> Associar:
        if len(self.pares) < 2:
            raise ValueError("são precisos pelo menos 2 pares")
        esquerdas = [p.esquerda for p in self.pares]
        direitas = [p.direita for p in self.pares]
        if len(set(esquerdas)) != len(esquerdas):
            raise ValueError("o lado esquerdo dos pares precisa ser único")
        if not self.direita_repete and len(set(direitas)) != len(direitas):
            raise ValueError("o lado direito repete; use direita_repete: true se for de propósito")
        if self.direita_repete and len(set(direitas)) < 2:
            raise ValueError("com direita_repete, são precisas pelo menos 2 respostas diferentes")
        if self.minimo_certos is not None and self.minimo_certos > len(self.pares):
            raise ValueError("minimo_certos é maior que o número de pares")
        return self


class EncontreProblema(DesafioBase):
    tipo: Literal["encontre_problema"]
    codigo: str
    linguagem: str
    linhas_corretas: list[Annotated[int, Field(ge=1)]]
    motivo: MultiplaEscolhaCampos | None = Field(
        default=None, description="Sem motivo, o bixo só marca as linhas (ex.: revisar um diff)."
    )
    minimo_linhas: Annotated[int, Field(ge=1)] | None = Field(
        default=None,
        description="Quantas das linhas_corretas bastam. Sem isto, todas. Marcar linha errada nunca vale.",
    )
    linhas_obrigatorias: list[Annotated[int, Field(ge=1)]] = Field(
        default=[], description="Linhas que precisam estar entre as marcadas mesmo com minimo_linhas."
    )

    @model_validator(mode="after")
    def _linhas_existem(self) -> EncontreProblema:
        total = len(self.codigo.rstrip("\n").split("\n"))
        fora = [n for n in self.linhas_corretas if n > total]
        if fora:
            raise ValueError(f"linhas_corretas {fora} passam do fim do código ({total} linhas)")
        if not self.linhas_corretas:
            raise ValueError("linhas_corretas não pode ser vazia")
        if self.minimo_linhas is not None and self.minimo_linhas > len(self.linhas_corretas):
            raise ValueError("minimo_linhas é maior que o número de linhas_corretas")
        soltas = set(self.linhas_obrigatorias) - set(self.linhas_corretas)
        if soltas:
            raise ValueError(f"linhas_obrigatorias {sorted(soltas)} não estão em linhas_corretas")
        return self


class CritiqueResposta(DesafioBase):
    tipo: Literal["critique_resposta"]
    pergunta: str
    resposta_ia: str
    analise: MultiplaEscolhaCampos


class Numerica(DesafioBase):
    tipo: Literal["numerica"]
    valor: float
    tolerancia: Annotated[float, Field(ge=0)] = 0


class EditorCodigo(DesafioBase):
    tipo: Literal["editor_codigo"]
    linguagem: Literal["ts", "js", "html", "python", "sql", "texto"]
    inicial: str = Field(description="Caminho do arquivo inicial, relativo a desafios/.")
    testes: str = Field(description="Caminho dos testes escondidos, relativo a desafios/.")
    pagina: str | None = Field(
        default=None,
        description="Em js e ts: caminho da página HTML fixa onde o código roda (relativo a desafios/).",
    )

    @model_validator(mode="after")
    def _pagina_so_em_js(self) -> EditorCodigo:
        if self.pagina and self.linguagem not in ("js", "ts"):
            raise ValueError("pagina só vale com linguagem js ou ts (em html, o código já é a página)")
        return self


Verificacao = Literal[
    "pr_aberto",
    "nao_da_main",
    "descricao_preenchida",
    "ci_verde",
    "protecao_main",
    "main_exige_review",
    "main_exige_ci",
    "main_sem_force_push",
    "aprovado_por_monitor",
]


class Repositorio(DesafioBase):
    tipo: Literal["repositorio"]
    repositorio_modelo: str
    verificacoes: list[Verificacao]
    job_do_ci: str | list[str] | None = Field(
        default=None,
        description=(
            "Com ci_verde: o nome do job do CI que precisa passar (um por desafio), ou uma lista de jobs"
            " que precisam existir e passar. Sem isto, todos os que rodaram."
        ),
    )

    @model_validator(mode="after")
    def _job_so_com_ci(self) -> Repositorio:
        if self.job_do_ci and "ci_verde" not in self.verificacoes:
            raise ValueError("job_do_ci só vale com a verificação ci_verde")
        return self


class FalhaDoExercicio(Base):
    id: Annotated[str, Field(pattern=r"^[a-z][a-z0-9_]*$")]
    nome: str = Field(description="Aparece para o bixo só depois que ele acha esta falha.")


class CodigoVerificacao(DesafioBase):
    tipo: Literal["codigo_verificacao"]
    como_obter: str = Field(
        description="Markdown com o passo a passo. {api} vira o endereço da API e {github}, o login do bixo."
    )
    exercicio: str = Field(description="Qual exercício gera o código (app/codigos.py, EXERCICIOS).")
    falhas: list[FalhaDoExercicio] = Field(
        default=[],
        description="Exercício com vários códigos, um por falha achada. Vazio: um código só.",
    )
    minimo_certos: Annotated[int, Field(ge=1)] | None = Field(
        default=None, description="Com falhas: quantos códigos bastam. Sem isto, todos."
    )

    @model_validator(mode="after")
    def _exercicio_existe(self) -> CodigoVerificacao:
        from ..codigos import EXERCICIOS

        if self.exercicio not in EXERCICIOS:
            raise ValueError(f"exercicio {self.exercicio!r} não existe; os que existem: {sorted(EXERCICIOS)}")
        conhecidas = EXERCICIOS[self.exercicio]
        ids = [f.id for f in self.falhas]
        if len(set(ids)) != len(ids):
            raise ValueError("falha repetida")
        if conhecidas and not ids:
            raise ValueError(f"o exercicio {self.exercicio!r} tem várias falhas; liste em falhas")
        if desconhecidas := sorted(set(ids) - set(conhecidas)):
            raise ValueError(f"falhas que o exercicio {self.exercicio!r} não tem: {desconhecidas}")
        if self.minimo_certos is not None:
            if not ids:
                raise ValueError("minimo_certos só vale com falhas")
            if self.minimo_certos > len(ids):
                raise ValueError("minimo_certos é maior que o número de falhas")
        return self


class ErroComum(Base):
    padrao: str
    mensagem: str


# A regex roda no navegador (JavaScript) e na correção (Python): só o que vale igual nos dois.
_SO_DO_PYTHON = ("(?P", "\\A", "\\Z", "(?#", "(?x", "(?s", "(?m", "(?i")


class PassoTerminal(Base):
    objetivo: str = Field(description="O que o bixo precisa fazer neste passo (Markdown curto).")
    prompt: str = Field(default="$", description="O que aparece antes do cursor, como ubuntu@vm:~$")
    aceita: list[str] = Field(min_length=1, description="Regex dos comandos que cumprem o passo.")
    saida: str = ""
    erro_comum: list[ErroComum] = []

    @model_validator(mode="after")
    def _regex_validas(self) -> PassoTerminal:
        for padrao in [*self.aceita, *(e.padrao for e in self.erro_comum)]:
            try:
                re.compile(padrao)
            except re.error as e:
                raise ValueError(f"regex inválida {padrao!r}: {e}") from e
            if any(t in padrao for t in _SO_DO_PYTHON):
                raise ValueError(f"regex {padrao!r} usa algo que o JavaScript do navegador não entende")
        return self


class SimuladorTerminal(DesafioBase):
    tipo: Literal["simulador_terminal"]
    cenario: list[PassoTerminal] = Field(min_length=1)


Desafio = Annotated[
    MultiplaEscolha
    | Ordenar
    | Associar
    | EncontreProblema
    | CritiqueResposta
    | Numerica
    | EditorCodigo
    | Repositorio
    | CodigoVerificacao
    | SimuladorTerminal,
    Field(discriminator="tipo"),
]

TIPOS_QUE_EXIGEM_DICA = {"editor_codigo", "repositorio"}
