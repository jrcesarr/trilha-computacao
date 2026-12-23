# Loja do M18 (Trilha Comp)

A API de uma lojinha com **seis falhas de segurança plantadas**. É o ambiente de exercício do M18: aqui você pode atacar à vontade, porque o app é seu e roda só na sua máquina. Fora daqui, só teste a segurança do que é seu ou de quem te autorizou por escrito.

## Como rodar

```
cp .env.example .env      # e preencha GITHUB e API_TRILHA
uv run --env-file .env uvicorn app.main:app --reload --port 8018
```

Abra http://localhost:8018/docs para ver as rotas. Você entra com o usuário `voce` e o PIN `2468`:

```
curl -X POST localhost:8018/login -H 'content-type: application/json' \
  -d '{"login": "voce", "pin": "2468"}'
```

O token que volta vai no header `Authorization: Bearer <token>`. O banco fica em memória e volta ao começo toda vez que o app reinicia. Os arquivos do servidor ficam na pasta `dados/`.

## D3: ache as falhas

Cada falha explorada mostra um **código do D3**, que é seu (depende do seu GitHub). O app busca os códigos na API da Trilha quando sobe; se aparecer `SEM-CODIGO`, confira o `.env`.

Não leia o código procurando a palavra "código": leia procurando a falha, como um atacante faria com um app de verdade. Algumas pistas do que olhar:

- as rotas de pedidos, com o pedido de outra pessoa;
- a busca de produtos;
- a página de um produto, aberta no navegador, depois de comentar;
- os arquivos do repositório, como se você tivesse achado este código no GitHub;
- o `AVISOS.md` e a versão das bibliotecas;
- o login de outra pessoa, a `bia`.

## D4: scanners

O job `D4 scanners` do CI roda o gitleaks (segredo no código) e o `pip-audit` (dependência com falha conhecida). Para rodar na sua máquina:

```
uv export --frozen --no-dev --no-hashes --no-emit-project -o /tmp/requisitos.txt
uvx pip-audit -r /tmp/requisitos.txt --no-deps --disable-pip
```

O gitleaks é um binário: veja como instalar em https://github.com/gitleaks/gitleaks e rode `gitleaks dir .`.

Corrija o que eles acharem. Falhas novas são publicadas o tempo todo, então o `pip-audit` pode apontar alguma coisa que não existia quando este exercício foi escrito: atualize também.

## D5: o dono do pedido

Corrija as rotas de `app/routers/pedidos.py` e escreva em `tests/test_dono.py` os testes de que um usuário não vê, não edita e não cancela o pedido de outro. O job `D5 dono do pedido` roda os seus testes no seu código (precisam passar) e em versões com bug, da pasta `mutantes/d5/` (precisam falhar em cada uma):

```
uv run python scripts/mutacao.py app/routers/pedidos.py tests/test_dono.py mutantes/d5
```
