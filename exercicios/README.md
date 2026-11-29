# Repositórios de exercício

Alguns desafios da trilha são feitos num repositório de verdade no GitHub. O conteúdo deles fica aqui, e um TL publica cada um na organização da Comp antes da semana do módulo.

| Pasta | Desafio | Como publicar |
|---|---|---|
| `trilha-git-m2/` | M02 D5, primeiro PR | Criar o repositório público `trilha-git-m2` na organização e subir os arquivos da pasta. Em Settings > Branches, proteger a `main`. |
| `trilha-git-m2-conflito/` | M02 D6, resolver conflito | Rodar `./criar.sh <org>` e seguir o que ele imprime. O repositório precisa ser marcado como template. |
| `trilha-landing-m3/` | M03 D5, landing por PR | Criar o repositório público `trilha-landing-m3` com os arquivos da pasta e marcar como template. |
| `trilha-fastapi-m9/` | M09 D3 a D6, API de tarefas | Criar o repositório público `trilha-fastapi-m9` com os arquivos da pasta (inclusive `.github/`) e marcar como template. Os nomes dos jobs em `.github/workflows/testes.yml` são os `job_do_ci` dos desafios: se mudar um, mude o outro. |
| `trilha-fastapi-m10/` | M10 D5 e D6, CORS e só o dono apaga | Igual ao `trilha-fastapi-m9`: repositório público `trilha-fastapi-m10`, com `.github/`, marcado como template. |
| `trilha-testes-m11/` | M11 D3 a D5, testes com mutantes | Repositório público `trilha-testes-m11`, com `.github/`, marcado como template. Sem a pasta `front/node_modules/`. |
| `trilha-banco-m12/` | M12 D5 e D6, migration e injeção de SQL | Repositório público `trilha-banco-m12`, com `.github/`, marcado como template. O CI sobe um Postgres próprio, sem segredo nenhum. |
| `trilha-docker-m13/` | M13 D5, Dockerfile e Compose | Repositório público `trilha-docker-m13`, com `.github/`, marcado como template. O CI usa o Docker que já vem no GitHub Actions. |
| `trilha-ci-m15/` | M15 D4 e D5, CI e regras da main | Repositório público `trilha-ci-m15`, marcado como template, sem `front/node_modules/` e sem `.venv/`. Ele não tem `.github/`: o workflow é o que o bixo escreve. Os nomes `back` e `front` dos jobs são o `job_do_ci` do D4. |
| `trilha-integracoes-m16/` | M16 D4 e D5, webhook e API externa | Repositório público `trilha-integracoes-m16`, com `.github/`, marcado como template. Os testes não chamam nenhum serviço de verdade: o webhook é assinado pelo teste e a API de frete é simulada. |
| `trilha-llm-m17/` | M17 D4 e D5, saída validada e avaliação | Repositório público `trilha-llm-m17`, com `.github/`, marcado como template. O CI usa um LLM simulado, sem chave nenhuma. |
| `trilha-seguranca-m18/` | M18 D3 a D5, falhas plantadas, scanners e dono do pedido | Repositório público `trilha-seguranca-m18`, com `.github/`, marcado como template. O app busca os códigos do D3 em `GET /exercicios/seguranca` da API da Trilha. O job do D4 baixa o gitleaks do GitHub e roda o `pip-audit`. |

O nome da organização aparece em `repositorio_modelo` nos desafios de repositório (`grep -rn repositorio_modelo content/`). Se a organização mudar, mude lá também.

A página pronta da landing (o gabarito, para os monitores) não fica neste repositório, que é público. Ela está com os TLs.
