"""Lê a pasta `content/`, valida cada arquivo e confere as regras entre arquivos.

Regras entre arquivos (seções 3, 4 e 7 da especificação):
- ids únicos;
- `[[termo]]` no texto e `termos:` no cabeçalho existem no dicionário;
- `depende_de` cita desafios que existem, do mesmo módulo, e não há ciclo;
- desafios em que o bixo escreve algo têm dica;
- arquivos citados (dica, inicial, testes, pagina) existem.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

import yaml
from pydantic import TypeAdapter, ValidationError

from .modelos import (
    TIPOS_QUE_EXIGEM_DICA,
    CabecalhoModulo,
    Desafio,
    EditorCodigo,
    Termo,
    Trilha,
)

# `[[id]]` ou `[[id|texto que aparece]]` (para plural e flexões: `[[commit|commits]]`).
RE_TERMO = re.compile(r"\[\[([^\[\]|]+)(?:\|[^\[\]]+)?\]\]")
RE_FRONTMATTER = re.compile(r"\A---\n(.*?)\n---\n(.*)\Z", re.DOTALL)

_adaptador_desafio = TypeAdapter(Desafio)
_adaptador_termos = TypeAdapter(list[Termo])


@dataclass
class Modulo:
    cabecalho: CabecalhoModulo
    texto: str
    pasta: Path
    desafios: list = field(default_factory=list)


@dataclass
class Conteudo:
    trilhas: dict[str, Trilha] = field(default_factory=dict)
    modulos: dict[str, Modulo] = field(default_factory=dict)
    termos: dict[str, Termo] = field(default_factory=dict)
    erros: list[str] = field(default_factory=list)

    @property
    def ok(self) -> bool:
        return not self.erros


def _ler_yaml(caminho: Path, conteudo: Conteudo):
    try:
        return yaml.safe_load(caminho.read_text(encoding="utf-8"))
    except yaml.YAMLError as e:
        conteudo.erros.append(f"{caminho}: YAML inválido: {e}")
        return None


def _erro_pydantic(caminho: Path, e: ValidationError) -> list[str]:
    return [
        f"{caminho}: {'.'.join(str(p) for p in err['loc']) or '(raiz)'}: {err['msg']}" for err in e.errors()
    ]


def carregar(raiz: Path) -> Conteudo:
    c = Conteudo()
    _carregar_dicionario(raiz / "dicionario" / "termos.yaml", c)

    pasta_trilhas = raiz / "trilhas"
    if not pasta_trilhas.is_dir():
        c.erros.append(f"{pasta_trilhas}: pasta não encontrada")
        return c

    for pasta_trilha in sorted(p for p in pasta_trilhas.iterdir() if p.is_dir()):
        _carregar_trilha(pasta_trilha, c)

    _validar_cruzado(c)
    return c


def _carregar_dicionario(caminho: Path, c: Conteudo) -> None:
    if not caminho.exists():
        c.erros.append(f"{caminho}: dicionário não encontrado")
        return
    dados = _ler_yaml(caminho, c)
    if dados is None:
        return
    try:
        termos = _adaptador_termos.validate_python(dados)
    except ValidationError as e:
        c.erros.extend(_erro_pydantic(caminho, e))
        return
    for t in termos:
        if t.id in c.termos:
            c.erros.append(f"{caminho}: termo repetido: {t.id}")
        c.termos[t.id] = t


def _carregar_trilha(pasta: Path, c: Conteudo) -> None:
    arq = pasta / "trilha.yaml"
    if not arq.exists():
        c.erros.append(f"{arq}: arquivo não encontrado")
        return
    dados = _ler_yaml(arq, c)
    if dados is None:
        return
    try:
        trilha = Trilha.model_validate(dados)
    except ValidationError as e:
        c.erros.extend(_erro_pydantic(arq, e))
        return
    if trilha.id != pasta.name:
        c.erros.append(f"{arq}: o id {trilha.id} difere do nome da pasta {pasta.name}")
    c.trilhas[trilha.id] = trilha

    for pasta_mod in sorted(p for p in pasta.iterdir() if p.is_dir()):
        _carregar_modulo(pasta_mod, trilha, c)


def _carregar_modulo(pasta: Path, trilha: Trilha, c: Conteudo) -> None:
    arq = pasta / "modulo.md"
    if not arq.exists():
        c.erros.append(f"{arq}: arquivo não encontrado")
        return
    m = RE_FRONTMATTER.match(arq.read_text(encoding="utf-8"))
    if not m:
        c.erros.append(f"{arq}: falta o cabeçalho entre linhas '---'")
        return
    try:
        cab = CabecalhoModulo.model_validate(yaml.safe_load(m.group(1)))
    except (yaml.YAMLError, ValidationError) as e:
        if isinstance(e, ValidationError):
            c.erros.extend(_erro_pydantic(arq, e))
        else:
            c.erros.append(f"{arq}: cabeçalho YAML inválido: {e}")
        return
    if cab.trilha != trilha.id:
        c.erros.append(f"{arq}: trilha {cab.trilha} difere da pasta {trilha.id}")
    if cab.id in c.modulos:
        c.erros.append(f"{arq}: módulo repetido: {cab.id}")
        return

    modulo = Modulo(cabecalho=cab, texto=m.group(2), pasta=pasta)
    c.modulos[cab.id] = modulo

    pasta_desafios = pasta / "desafios"
    if pasta_desafios.is_dir():
        for arq_d in sorted(pasta_desafios.glob("*.yaml")):
            _carregar_desafio(arq_d, modulo, c)


RE_TESTE = re.compile(r"""^\s*@?teste\(\s*(['"])(.+?)\1""", re.MULTILINE)


def nomes_dos_testes(codigo: str) -> list[str]:
    """Os nomes em `teste('nome', ...)` (em Python, `@teste("nome")`), na ordem.

    O servidor exige um resultado aprovado para cada um.
    """
    return [m.group(2) for m in RE_TESTE.finditer(codigo)]


def _carregar_desafio(arq: Path, modulo: Modulo, c: Conteudo) -> None:
    dados = _ler_yaml(arq, c)
    if dados is None:
        return
    try:
        d = _adaptador_desafio.validate_python(dados)
    except ValidationError as e:
        c.erros.extend(_erro_pydantic(arq, e))
        return
    prefixo = modulo.cabecalho.id + "."
    if not d.id.startswith(prefixo):
        c.erros.append(f"{arq}: o id {d.id} deveria começar com {prefixo}")
    if d.tipo in TIPOS_QUE_EXIGEM_DICA and d.dica is None:
        c.erros.append(f"{arq}: desafio do tipo {d.tipo} precisa de dica")

    pasta_d = arq.parent
    citados = []
    if d.dica and d.dica.arquivo:
        citados.append(d.dica.arquivo)
    if isinstance(d, EditorCodigo):
        citados += [d.inicial, d.testes] + ([d.pagina] if d.pagina else [])
    for rel in citados:
        if not (pasta_d / rel).is_file():
            c.erros.append(f"{arq}: arquivo citado não existe: {rel}")
    if isinstance(d, EditorCodigo) and (pasta_d / d.testes).is_file():
        nomes = nomes_dos_testes((pasta_d / d.testes).read_text(encoding="utf-8"))
        if not nomes:
            c.erros.append(f"{arq}: {d.testes} não tem nenhum teste('nome', ...)")
        elif len(nomes) != len(set(nomes)):
            c.erros.append(f"{arq}: {d.testes} tem testes com o mesmo nome")

    modulo.desafios.append(d)


def _validar_cruzado(c: Conteudo) -> None:
    # Trilha cita módulos que existem, e todo módulo está numa trilha.
    for t in c.trilhas.values():
        for mid in t.modulos:
            if mid not in c.modulos:
                c.erros.append(f"trilha {t.id}: cita o módulo {mid}, que não existe")
    citados = {mid for t in c.trilhas.values() for mid in t.modulos}
    for mid in c.modulos:
        if mid not in citados:
            c.erros.append(f"módulo {mid}: não aparece em modulos: de nenhuma trilha.yaml")

    # Termos do dicionário apontam para módulos existentes.
    for t in c.termos.values():
        if t.modulo not in c.modulos:
            c.erros.append(f"dicionário: o termo {t.id} aponta para o módulo {t.modulo}, que não existe")

    ids_desafio: set[str] = set()
    for mod in c.modulos.values():
        # [[termo]] e termos: existem no dicionário.
        usados = set(RE_TERMO.findall(mod.texto)) | set(mod.cabecalho.termos)
        for termo in sorted(usados - c.termos.keys()):
            c.erros.append(f"módulo {mod.cabecalho.id}: termo [[{termo}]] não existe no dicionário")

        # ids únicos.
        for d in mod.desafios:
            if d.id in ids_desafio:
                c.erros.append(f"desafio repetido: {d.id}")
            ids_desafio.add(d.id)

        # Grafo: dependências existem, são do mesmo módulo, e não há ciclo.
        do_modulo = {d.id: d for d in mod.desafios}
        for d in mod.desafios:
            for dep in d.depende_de:
                if dep not in do_modulo:
                    c.erros.append(f"desafio {d.id}: depende de {dep}, que não existe neste módulo")
        ciclo = encontrar_ciclo({d.id: [x for x in d.depende_de if x in do_modulo] for d in mod.desafios})
        if ciclo:
            c.erros.append(f"módulo {mod.cabecalho.id}: ciclo em depende_de: {' -> '.join(ciclo)}")


def encontrar_ciclo(grafo: dict[str, list[str]]) -> list[str] | None:
    """Devolve um ciclo (lista de ids, o primeiro repetido no fim) ou None."""
    BRANCO, CINZA, PRETO = 0, 1, 2
    cor = dict.fromkeys(grafo, BRANCO)
    pilha: list[str] = []

    def visitar(no: str) -> list[str] | None:
        cor[no] = CINZA
        pilha.append(no)
        for viz in grafo.get(no, []):
            if cor.get(viz) == CINZA:
                return pilha[pilha.index(viz) :] + [viz]
            if cor.get(viz) == BRANCO:
                achou = visitar(viz)
                if achou:
                    return achou
        pilha.pop()
        cor[no] = PRETO
        return None

    for no in grafo:
        if cor[no] == BRANCO:
            achou = visitar(no)
            if achou:
                return achou
    return None
