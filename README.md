# Trilha Computação

Plataforma da trilha de treinamento da diretoria de Computação da ITA Júnior (turma 2027).

O bixo lê os módulos, resolve os desafios e acompanha o próprio progresso. O Tech Lead libera os módulos conforme o treinamento anda e vê onde a turma trava.

## Organização

| Pasta | O que tem |
|---|---|
| `frontend/` | React + Vite + TypeScript + Tailwind |
| `backend/` | FastAPI + Pydantic + SQLAlchemy (Postgres do Supabase) |
| `content/` | Texto dos módulos, desafios e dicionário, validados no CI |
| `docs/decisoes/` | Registros curtos das decisões de arquitetura |
| `docs/casos/` | Casos reais do projeto contados como material de treinamento |

O conteúdo fica no Git e o estado (liberação, tentativas, progresso) fica no banco.

## Como rodar no seu computador

Precisa de: Docker (aberto e rodando), Node 22 e [uv](https://docs.astral.sh/uv/). A CLI do Supabase roda pelo `npx supabase`, sem instalar nada a mais.

**1. Supabase (login e banco)**

1. Crie um OAuth App em github.com/settings/developers com o callback `http://127.0.0.1:54321/auth/v1/callback`.
2. Copie `supabase/.env.example` para `supabase/.env` e preencha o id e o segredo do app.
3. Rode `npx supabase start`. No fim ele mostra as chaves. Guarde só a publishable (`sb_publishable_...`); a secret (`sb_secret_...`) não é usada pelo projeto e nunca vai para o front.

**2. API**

```bash
cd backend
cp .env.example .env              # pode deixar SUPABASE_JWT_SECRET vazio
uv sync
uv run alembic upgrade head       # cria as tabelas
uv run sincronizar-conteudo       # copia content/ para o banco
uv run uvicorn app.main:app --reload
```

**3. Site**

```bash
cd frontend
cp .env.example .env.local        # cole a sb_publishable_... em VITE_SUPABASE_ANON_KEY
npm install
npm run dev                       # http://localhost:5173
```

O `npm run dev` prepara antes o que roda dentro do editor dos desafios, em `public/editor/` (fora do Git): o React dos desafios em TypeScript e o Pyodide (Python no navegador, uns 13 MB) dos desafios em Python e em SQL (as consultas rodam no SQLite que vem com ele).

Para liberar o M01 e ver os desafios, entre uma vez no site, vire TL com `uv run definir-papel <seu-github> tl` e use o **Painel do TL** no menu do site.

## Comandos

| Onde | Comando | Para quê |
|---|---|---|
| `backend/` | `uv run pytest` | Testes da API, da correção e do validador |
| `backend/` | `uv run ruff check . && uv run ruff format --check .` | Lint e formatação |
| `backend/` | `uv run validar-conteudo` | Confere `content/` (o CI roda em todo PR) |
| `backend/` | `uv run sincronizar-conteudo` | Copia `content/` para o banco (no deploy) |
| `backend/` | `uv run definir-papel <github> <bixo\|monitor\|gerente\|diretor\|tl>` | Muda o papel de alguém. Gerentes e diretor veem o painel, mas só o TL libera módulos |
| `frontend/` | `npm test` | Testes com Vitest |
| `frontend/` | `npm run lint && npm run typecheck` | Lint e tipos |

## O que já existe e o que falta

**Pronto no esqueleto:** formato do conteúdo e validador, módulo M01 de exemplo, banco com migrações, login com GitHub, correção no servidor de múltipla escolha, critique a resposta, ordenar, associar, encontre o problema e numérica, mapa de desafios, telas de Início, Trilhas, Módulo, Dicionário e painel do TL, e CI.

**Próximos passos:** editor de código (Monaco, Pyodide, PGlite), simulador de terminal, desafios de repositório e código de verificação, dica com registro de uso, telas de Progresso e Perfil, e a hospedagem.
