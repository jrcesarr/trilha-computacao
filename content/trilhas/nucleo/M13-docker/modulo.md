---
id: nucleo.M13
titulo: Docker
trilha: nucleo
ordem: 13
semana: "2º bim · S2"
duracao_min: 150
termos: [docker, imagem, container, maquina-virtual, dockerfile, camada, dockerignore, registry, compose, servico, volume]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o problema que o Docker resolve, e a diferença entre imagem e container.
2. Ler e escrever um `Dockerfile` para a API em FastAPI.
3. Usar os comandos do dia a dia: `build`, `run`, `ps`, `logs`, `exec` e `stop`.
4. Subir o front, o back e o Postgres juntos com o Docker Compose.
5. Explicar volumes, portas e variáveis de ambiente no Compose.

## O problema

"Na minha máquina funciona." A API roda no seu notebook e quebra no do colega: ele tem o Python 3.11, e você usou algo do 3.12. Ou falta uma biblioteca do sistema. Ou ele usa Windows, e o servidor, Linux. E para rodar o projeto do M12, cada pessoa ainda precisa instalar e configurar um Postgres.

O [[docker|Docker]] resolve isso levando o ambiente junto com o código: o sistema, a versão do Python, as dependências e o comando para rodar. Quem recebe não instala nada além do Docker, e o projeto roda igual em qualquer máquina, inclusive no servidor do M14.

## Imagem e container

Duas palavras que aparecem o tempo todo:

- A [[imagem]] é a receita congelada: um pacote com o sistema, as dependências e o seu código, pronto para rodar. Ela não muda.
- O [[container]] é a imagem rodando. Da mesma imagem, dá para subir vários containers, e cada um tem a própria memória e os próprios arquivos temporários.

Pense numa forma de bolo (a imagem) e nos bolos feitos com ela (os containers).

E qual a diferença para uma [[maquina-virtual|máquina virtual]]? A máquina virtual simula um computador inteiro, com o próprio sistema operacional: pesa gigabytes e leva minutos para ligar. O container divide o sistema da máquina e isola só o processo: pesa megabytes e sobe em segundos.

## Dockerfile

O [[dockerfile|Dockerfile]] é a receita da imagem. O da API do M12, linha a linha:

```dockerfile
FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /bin/uv

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY . .

EXPOSE 8000
CMD ["uv", "run", "--no-sync", "fastapi", "run", \
     "app/main.py", "--host", "0.0.0.0"]
```

| Linha | O que faz |
|---|---|
| `FROM` | A imagem de partida: um Linux pequeno (`slim`) com o Python 3.12 |
| `COPY --from=` | Copia o `uv` de dentro da imagem oficial dele |
| `WORKDIR` | A pasta onde os próximos comandos rodam, como um `cd` |
| `COPY` | Copia arquivos do seu projeto para dentro da imagem |
| `RUN` | Roda um comando na hora de montar a imagem, como instalar as dependências |
| `EXPOSE` | Documenta a porta que a aplicação usa |
| `CMD` | O comando que roda quando o container sobe |

O `--host 0.0.0.0` faz a API aceitar conexões de fora do container. Sem ele, ela só escuta o próprio container, e ninguém de fora consegue chamar.

### Camadas e cache

Cada linha do Dockerfile vira uma [[camada]]. Na próxima vez que você monta a imagem, o Docker reaproveita as camadas que não mudaram, até a primeira que mudou. Daí para baixo, refaz tudo.

É por isso que o Dockerfile copia o `pyproject.toml` e o `uv.lock` antes do código. As dependências mudam pouco, e o código muda toda hora. Assim, quando você muda uma rota, só o `COPY . .` refaz, e a instalação das dependências, que é lenta, vem do cache. Se o código fosse copiado antes, cada mudança reinstalaria tudo.

### .dockerignore

O `COPY . .` copia tudo da pasta. O [[dockerignore|`.dockerignore`]] diz o que fica de fora, no mesmo formato do `.gitignore`:

```
.env
.venv
.git
__pycache__
```

A `.venv` da sua máquina não serve dentro do container (o sistema é outro) e deixa a imagem enorme. E o `.env` tem segredos, que não podem ir para a imagem (veja o Cuidado de segurança).

## Comandos

| Comando | O que faz |
|---|---|
| `docker build -t catalogo .` | Monta a imagem a partir do Dockerfile da pasta, com o nome `catalogo` |
| `docker run -p 8000:8000 catalogo` | Sobe um container da imagem |
| `docker ps` | Lista os containers rodando (`-a` mostra os parados também) |
| `docker logs -f <container>` | Mostra o que o container imprimiu (`-f` segue ao vivo) |
| `docker exec -it <container> sh` | Abre um terminal dentro do container |
| `docker stop <container>` | Para o container |
| `docker rm <container>` | Apaga um container parado |
| `docker images` | Lista as imagens da sua máquina |

As imagens prontas, como a do Python e a do Postgres, vêm de um [[registry]], um repositório de imagens. O principal é o Docker Hub.

## Portas

Um container tem a rede dele, separada da sua máquina. O `-p` liga uma porta da sua máquina a uma porta do container:

```
docker run -p 8080:8000 catalogo
              ^^^^ ^^^^
              |    porta do container
              porta da sua máquina
```

Aqui, a API escuta a 8000 dentro do container, e você abre `localhost:8080` no navegador. A ordem é sempre a mesma: máquina primeiro, container depois.

## Compose

O projeto tem três partes: o front, a API e o banco. Subir cada uma com um `docker run` comprido, na ordem certa, cansa. O [[compose|Docker Compose]] descreve tudo num arquivo, o `compose.yaml`, e sobe junto com um comando. Cada parte é um [[servico|serviço]]:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - dados:/var/lib/postgresql/data

  api:
    build: .
    env_file: .env
    ports:
      - "8000:8000"
    depends_on:
      - db

  web:
    image: nginx:1.27-alpine
    volumes:
      - ./web:/usr/share/nginx/html:ro
    ports:
      - "8080:80"

volumes:
  dados:
```

O Compose cria uma rede interna para os serviços, em que cada um acha o outro pelo nome. Para a API, o banco está em `db:5432`, e não em `localhost`: dentro do container da API, `localhost` é o próprio container. Repare também que o `db` não tem `ports`. Ele não precisa ser alcançado de fora, só pela API, na rede interna.

```
$ docker compose up -d --build  # monta e sobe
$ docker compose ps             # o estado de cada um
$ docker compose logs -f api    # os logs da API
$ docker compose down           # para e apaga
```

## Volumes e variáveis

Um container é descartável: o `down` apaga os containers, e o que estava dentro deles vai junto. Para o banco, isso seria perder tudo. O [[volume]] é uma pasta guardada fora do container, que sobrevive ao `down` e é ligada de novo quando o container volta. No exemplo, o volume `dados` guarda os arquivos do Postgres. Para apagar os volumes também, de propósito, é `docker compose down -v`.

Um volume também pode ser uma pasta do seu projeto, como o `./web` do serviço `web`: o nginx serve os arquivos de lá, e o `:ro` deixa só para leitura.

As variáveis de ambiente vêm do `.env`, que fica fora do Git e fora da imagem. O `env_file: .env` passa todas para o container na hora de rodar, e o `${POSTGRES_PASSWORD}` lê uma delas dentro do próprio `compose.yaml`.

## Exemplo comentado

:::exemplo
O catálogo do M12 rodando inteiro com um `docker compose up`.

O `.env` (fora do Git), com a senha do banco e o endereço de conexão apontando para o serviço `db`. Use uma senha longa de verdade:

```
POSTGRES_PASSWORD=senha
DATABASE_URL=postgresql+psycopg://postgres:senha@db/postgres
```

A API precisa das tabelas antes de subir. Um script, o `iniciar.sh`, aplica as migrations e depois sobe a API:

```sh
#!/bin/sh
set -e
uv run --no-sync alembic upgrade head
exec uv run --no-sync fastapi run app/main.py \
  --host 0.0.0.0
```

O `set -e` para o script no primeiro erro: se a migration falhar, a API nem sobe, e o erro aparece no `docker compose logs api`. O Dockerfile é o da seção anterior, com o script no `CMD`:

```dockerfile
COPY . .

EXPOSE 8000
CMD ["sh", "iniciar.sh"]
```

No `compose.yaml`, a API espera o banco ficar pronto de verdade, e não só o container subir. Para isso, o `db` ganha um `healthcheck`:

```yaml
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - dados:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres"]
      interval: 2s
      retries: 30

  api:
    build: .
    env_file: .env
    ports:
      - "8000:8000"
    depends_on:
      db:
        condition: service_healthy
```

E para subir tudo:

```
$ cp .env.example .env
$ docker compose up -d --build
$ curl localhost:8000/health
{"status":"ok","banco":"ok"}
```

Uma pessoa nova no projeto clona, cria o `.env` e roda um comando. Sem instalar Python nem Postgres.
:::

## Cuidado de segurança

:::seguranca
Não copie o `.env` para dentro da imagem. Uma imagem publicada num registry, ou entregue para alguém, leva o segredo junto, e qualquer um abre a imagem e lê. Ponha o `.env` no `.dockerignore`, e passe as variáveis na hora de rodar.

Use imagens oficiais e com versão fixa: `python:3.12-slim`, e não `python:latest`. O `latest` muda sem aviso, e um dia a imagem monta com uma versão que quebra o projeto. E uma imagem de um desconhecido pode ter qualquer coisa dentro.

Não publique a porta do Postgres. Sem o `ports` no serviço `db`, só os containers da rede interna chegam nele. Com `5432:5432` num servidor, o banco fica aberto para a internet, e robôs tentam senhas o dia inteiro.
:::
