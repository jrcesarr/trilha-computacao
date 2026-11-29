"""markdownzinho: transforma um markdown bem simples em HTML.

    **negrito**, *itálico*, quebra de linha
    [[incluir:caminho]] para incluir um trecho pronto (rodapé, assinatura)

Copiada para cá na versão abaixo. Veja AVISOS.md, na raiz do projeto.
"""

import html
import re
from pathlib import Path

__version__ = "1.1.0"

_INCLUIR = re.compile(r"\[\[incluir:([^\]]+)\]\]")


def _incluir(m: re.Match[str]) -> str:
    try:
        return html.escape(Path(m.group(1).strip()).read_text(encoding="utf-8"))
    except OSError:
        return ""


def para_html(texto: str) -> str:
    saida = html.escape(texto)
    saida = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", saida)
    saida = re.sub(r"\*(.+?)\*", r"<i>\1</i>", saida)
    saida = _INCLUIR.sub(_incluir, saida)
    return saida.replace("\n", "<br>")
