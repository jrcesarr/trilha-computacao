# 0002 · O front usa o Supabase só para o login

**Data:** 28/11/2026 · **Situação:** aceita

## Contexto
O Supabase oferece login, banco e uma API REST pronta sobre o banco. Os desafios objetivos têm o gabarito em `desafios.dados`, e a correção precisa acontecer longe do navegador.

## Decisão
- O front fala com o Supabase só para entrar com GitHub (`signInWithOAuth`). Todo o resto passa pela nossa API FastAPI.
- A API confere o JWT do Supabase em cada requisição: pelo algoritmo do próprio token, com as chaves públicas (JWKS) do projeto (ES256/RS256) ou com `SUPABASE_JWT_SECRET` nos projetos antigos (HS256).
- O perfil é criado na primeira visita com papel `bixo`. Monitor e TL são definidos com `uv run definir-papel <github> <papel>`.
- Todas as tabelas têm RLS ligado e sem políticas, e os papéis `anon` e `authenticated` não têm permissão nelas. Assim a API REST do Supabase não lê nada, mesmo com a chave pública que fica no navegador. A API conecta como dona das tabelas e não é afetada.

## Consequências
- **Toda tabela nova precisa ligar o RLS na própria migração.** Sem isso, ela fica legível pela chave anon.
- Uma regra de acesso só existe num lugar: a API. Não há políticas de RLS para manter em paralelo.
- Monitores e TLs veem módulos ainda fechados, para revisar antes da turma.
