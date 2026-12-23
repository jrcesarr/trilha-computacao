"""Configuração lida das variáveis de ambiente (ou do arquivo .env)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

RAIZ_REPO = Path(__file__).resolve().parents[2]


class Config(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+psycopg://postgres:postgres@127.0.0.1:54322/postgres"
    """Banco do Supabase. O padrão é o Postgres do `supabase start` local."""

    supabase_url: str = "http://127.0.0.1:54321"
    supabase_jwt_secret: str | None = None
    """Segredo HS256 dos JWTs. Se ficar vazio, a API usa as chaves públicas (JWKS) do Supabase."""

    github_token: str | None = None
    """Token só de leitura do GitHub, para os desafios de repositório. Sem ele: 60 consultas por hora."""

    segredo_codigos: str | None = None
    """Segredo dos códigos de verificação (desafios como o do curl, no M07). Sem ele, esses desafios
    ficam indisponíveis. Gere com `python -c "import secrets; print(secrets.token_urlsafe(32))"`."""

    cors_origens: list[str] = ["http://localhost:5173"]
    pasta_conteudo: Path = RAIZ_REPO / "content"


@lru_cache
def config() -> Config:
    return Config()
