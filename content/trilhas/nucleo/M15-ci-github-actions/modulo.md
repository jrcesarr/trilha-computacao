---
id: nucleo.M15
titulo: CI com GitHub Actions
trilha: nucleo
ordem: 15
semana: "2º bim · S2–S3"
duracao_min: 120
termos: [integracao-continua, entrega-continua, workflow, job, step, runner, action, check, lint, ruff, eslint, protecao-de-branch, secret]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o que é CI e CD, e por que eles existem.
2. Ler e escrever um workflow do GitHub Actions.
3. Rodar o lint e os testes do back e do front em todo PR.
4. Proteger a `main`: PR obrigatório, review e CI verde.
5. Usar os secrets do GitHub sem expor nada.
6. Fazer um deploy automático para a VM depois do merge.

## Por que CI

No M11, você escreveu testes. Mas ninguém roda todos os testes à mão antes de cada merge: um esquece, outro roda só os do back, e o bug entra na `main` numa sexta à noite.

A [[integracao-continua|integração contínua]], ou CI, resolve isso rodando o lint e os testes sozinha, num computador do GitHub, em todo PR. Se algo quebra, o PR fica vermelho, e todo mundo vê antes do merge. Você já viu isso acontecer: os desafios de repositório desde o M09 conferem o CI do seu PR.

A [[entrega-continua|entrega contínua]], ou CD, é o passo seguinte: depois do merge, o deploy também acontece sozinho. O que você fez à mão no M14, `git pull` e `docker compose up`, passa a rodar a cada merge na `main`.

## Anatomia de um workflow

No GitHub Actions, cada [[workflow]] é um arquivo YAML na pasta `.github/workflows/` do repositório. Um workflow para o back do mural de avisos:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  back:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: back
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
      - run: uv sync --locked
      - run: uv run ruff check .
      - run: uv run pytest
```

| Chave | O que faz |
|---|---|
| `name` | O nome do workflow, que aparece na aba Actions |
| `on` | Quando ele roda: aqui, em todo PR e a cada commit que chega na `main` |
| `jobs` | As tarefas do workflow. Cada [[job]] roda numa máquina nova, e os jobs rodam ao mesmo tempo |
| `runs-on` | Em que máquina o job roda. O `ubuntu-latest` é um Linux limpo, criado só para ele |
| `working-directory` | A pasta onde os comandos rodam, como um `cd back` antes de cada um |
| `steps` | Os passos do job, em ordem. Se um [[step]] falha, os seguintes não rodam, e o job fica vermelho |
| `uses` | Usa uma [[action]] pronta, como a que baixa o código do repositório |
| `run` | Roda um comando no terminal, como você faria na sua máquina |

A máquina em que o job roda é o [[runner]]. Ele começa vazio: sem o seu código, sem o uv, sem as dependências. Por isso os primeiros passos são sempre baixar o código (`actions/checkout`) e preparar as ferramentas (`setup-uv`, `setup-node`).

O `--locked` no `uv sync` faz o CI falhar se o `uv.lock` não bater com o `pyproject.toml`. Assim, ninguém esquece de mandar o lock atualizado.

### Quando o workflow roda

| Trecho do `on` | Quando roda |
|---|---|
| `pull_request` | Quando um PR é aberto, e a cada push nele |
| `push`, com `branches: [main]` | Quando um commit chega na `main`, como no merge de um PR |
| `workflow_dispatch` | Quando alguém clica em **Run workflow** na aba Actions |
| `schedule`, com `cron` | Num horário, no mesmo formato do cron do M14, em UTC |

## Lint

O [[lint]] é um revisor automático, que lê o código sem rodar e aponta erros simples e problemas de estilo: uma variável que não é usada, um import que falta, um `==` comparando com `None`. É mais rápido que os testes, então vem antes no CI: se o lint quebra, nem vale esperar os testes.

- No Python, o [[ruff]]. O `ruff check` procura erros, e o `ruff format --check` confere se o código está formatado. Na sua máquina, `ruff check --fix` e `ruff format` corrigem quase tudo sozinhos.
- No front, o [[eslint|ESLint]]. Com o plugin do React, ele pega, por exemplo, um `useEffect` que usa uma variável sem ela estar na lista de dependências.

As regras ficam no próprio repositório, no `pyproject.toml` e no `eslint.config.js`, para que a sua máquina e o CI usem as mesmas.

## Back e front no CI

O front ganha um job próprio, ao lado do back, no mesmo workflow:

```yaml
  front:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: front
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: front/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm test
```

O `npm ci` instala exatamente o que está no `package-lock.json`, sem atualizar nada, como o `--locked` do uv. O `cache: npm` guarda os pacotes baixados entre uma execução e outra, e o CI fica mais rápido.

Como os dois jobs rodam ao mesmo tempo, o PR mostra dois resultados separados, `back` e `front`. Cada um é um [[check]]: a bolinha verde, vermelha ou amarela ao lado do commit. Clicando em **Details**, você vê o log de cada step, e o erro está quase sempre nas últimas linhas do step vermelho.

### Um banco no CI

Se os testes precisam de um Postgres, como os do M12, o job sobe um como serviço, que vive só enquanto o job roda:

```yaml
  back:
    runs-on: ubuntu-latest
    services:
      db:
        image: postgres:17
        env:
          POSTGRES_PASSWORD: teste
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 2s
          --health-retries 30
    env:
      DATABASE_URL: >-
        postgresql+psycopg://postgres:teste@localhost
```

A senha `teste` pode ficar no arquivo: esse banco nasce vazio e some no fim do job, e ninguém de fora chega nele.

## Proteção da main

Com o CI rodando, falta impedir o merge quando ele está vermelho. No M02, você viu que a `main` é protegida. Agora você configura isso, com uma [[protecao-de-branch|regra de proteção]].

No repositório, vá em **Settings > Rules > Rulesets** e clique em **New ruleset > New branch ruleset**:

1. Dê um nome, como `main protegida`, e deixe o **Enforcement status** em **Active**.
2. Em **Target branches**, clique em **Add target > Include default branch**.
3. Marque **Restrict deletions** e **Block force pushes**.
4. Marque **Require a pull request before merging**, com **Required approvals** em 1.
5. Marque **Require status checks to pass**, clique em **Add checks** e escolha `back` e `front`. Eles só aparecem na lista depois de rodarem uma vez.
6. Salve com **Create**.

Daí em diante, ninguém faz push direto na `main`, nem você, e o botão de merge fica bloqueado até o CI passar e alguém aprovar.

Quem aprova não pode ser quem abriu o PR, e a aprovação só conta se vier de alguém com acesso de escrita. Num repositório só seu, adicione o seu monitor em **Settings > Collaborators** para a aprovação dele valer.

Existe também a proteção antiga, em **Settings > Branches** (classic). Ela faz o mesmo, mas use o ruleset: o GitHub recomenda, e é o que o site confere no desafio.

## Secrets

Para o deploy, o CI vai precisar da chave SSH da VM. Ela não pode ficar no código do workflow, que está no repositório. Para isso existem os [[secret|secrets]]: em **Settings > Secrets and variables > Actions**, clique em **New repository secret**, dê um nome e cole o valor. Ninguém mais consegue ler o valor depois de salvo, nem você.

No workflow, o secret chega por uma variável de ambiente:

```yaml
      - name: Chama a API do pagamento
        env:
          API_KEY: ${{ secrets.API_KEY }}
        run: uv run python scripts/conferir.py
```

O GitHub troca o valor de um secret por `***` quando ele aparece no log, mas não conte com isso. Basta o valor sair um pouco diferente, como em base64 ou cortado ao meio, para passar pela máscara. Nunca faça `echo` de um secret, nem para depurar.

Um PR que vem de um fork, ou seja, de uma cópia do repositório na conta de outra pessoa, roda o CI sem os secrets. É de propósito: senão, qualquer um abriria um PR com um workflow que manda os seus secrets para fora.

Para um valor que não é segredo, como o IP da VM, use uma variável, na aba **Variables** da mesma tela: `${{ vars.VM_IP }}`.

## Deploy automático

O deploy é mais um job no mesmo workflow. Ele espera os outros passarem, com o `needs`, e só roda depois do merge, com o `if`:

```yaml
  deploy:
    needs: [back, front]
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    steps:
      - name: Prepara a chave SSH
        env:
          CHAVE: ${{ secrets.SSH_CHAVE }}
          HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          mkdir -p ~/.ssh
          printf '%s\n' "$CHAVE" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          printf '%s\n' "$HOSTS" > ~/.ssh/known_hosts
      - name: Atualiza a VM
        env:
          VM_IP: ${{ vars.VM_IP }}
        run: >-
          ssh ubuntu@$VM_IP
          "cd catalogo && git pull &&
          sudo docker compose up -d --build"
```

Como o `on` só tem `push` para a `main`, o `github.event_name == 'push'` já quer dizer "depois do merge". Num PR, o job aparece como pulado.

O que vai em cada secret:

- `SSH_CHAVE`: a chave privada de um par novo, criado só para o deploy, com `ssh-keygen -t ed25519 -f deploy`. A pública, `deploy.pub`, vai para o `authorized_keys` da VM. Se um dia esse par vazar, você apaga uma linha e o seu acesso pessoal continua.
- `SSH_KNOWN_HOSTS`: a identidade da VM, que você pega da sua máquina com `ssh-keyscan 203.0.113.10`. Com ela, o CI só conversa com a VM certa, e não com alguém no meio do caminho.

O secret entra pelo `env`, e não escrito direto no `run`. Escrito no `run`, o valor vira parte do script, e um caractere especial nele pode virar comando.

## Exemplo comentado

:::exemplo
O CI completo do mural de avisos, em `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  back:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: back
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
      - run: uv sync --locked
      - run: uv run ruff check .
      - run: uv run ruff format --check .
      - run: uv run pytest

  front:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: front
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: front/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm test
```

O `permissions: contents: read` diz que o workflow só pode ler o repositório. Sem isso, ele recebe permissões maiores do que precisa, como escrever no repositório. O job de deploy, da seção anterior, entra no fim, para quem tem uma VM.

Agora, um PR que mexe no `POST /avisos` e tira sem querer o mínimo de 3 caracteres do título:

1. O PR abre, e os dois checks começam amarelos.
2. O `front` fica verde. O `back` fica vermelho no step `uv run pytest`: o `Details` mostra `test_titulo_curto_demais` falhando, com o `assert 201 == 422`.
3. Na página do PR, o botão de merge fica cinza, com o aviso de que os checks obrigatórios falharam. Nem o dono do repositório passa por cima.
4. Quem abriu o PR roda `uv run pytest` na própria máquina, vê o mesmo erro, corrige e faz push na mesma branch.
5. O CI roda de novo sozinho, os dois ficam verdes, o monitor aprova, e o merge libera.

O bug nunca chegou na `main`.
:::

## Cuidado de segurança

:::seguranca
Secret nunca aparece em `echo`, em log ou escrito no código do workflow. Ele entra pelo `env` do step, e só no step que precisa dele.

Cada action de terceiros roda código no seu repositório, com acesso ao que o job tem, inclusive aos secrets. Use as oficiais (`actions/...`) ou as de autor conhecido, como a do uv, sempre com a versão fixa depois do `@`. O que você consegue fazer com um `run` de uma linha, como o SSH do deploy, faça sem action.

Dê ao workflow só as permissões de que ele precisa, com o `permissions:` no começo do arquivo. Para lint e testes, `contents: read` basta.

Use um par de chaves só para o deploy, diferente do seu, e guarde a identidade da VM no `known_hosts`. Se o par do deploy vazar, você troca só ele.
:::
