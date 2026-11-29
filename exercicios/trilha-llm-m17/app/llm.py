"""O cliente do LLM de verdade: o SDK da OpenAI apontando para o Groq, que fala a mesma API.

Nos testes e no CI, ninguém usa este arquivo: o LLM é simulado (app/llm_simulado.py).
"""

import os

from openai import OpenAI


def cliente_llm() -> OpenAI:
    return OpenAI(base_url="https://api.groq.com/openai/v1", api_key=os.environ["GROQ_API_KEY"])


def modelo_llm() -> str:
    return os.environ.get("LLM_MODELO", "llama-3.3-70b-versatile")
