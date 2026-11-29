---
id: nucleo.M11
titulo: Testes
trilha: nucleo
ordem: 11
semana: "1º bim · S7"
duracao_min: 150
termos: [teste-automatizado, assert, pytest, vitest, teste-unitario, teste-de-integracao, teste-ponta-a-ponta, testclient, testing-library, caso-de-borda, mock, cobertura, teste-de-mutacao]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o que um teste automatizado garante, e o que não garante.
2. Escrever testes unitários em pytest e em Vitest.
3. Testar uma rota do FastAPI com o `TestClient`.
4. Testar um componente React simples.
5. Escolher o que testar: o caminho feliz, os erros e os casos de borda.
6. Usar um teste para conferir código que veio de uma IA.

## Por que testar

Um [[teste-automatizado|teste automatizado]] é um código que confere o seu código. Você escreve uma vez, e ele roda sempre que alguém muda algo: na sua máquina, em segundos, e no CI (M15), a cada push. Se alguém quebrar o que funcionava, o PR fica vermelho antes de chegar no cliente.

Sem teste, conferir é abrir o navegador e clicar em tudo de novo, a cada mudança. Ninguém faz isso direito na décima vez.

E com IA escrevendo código, o teste ficou mais importante. A IA escreve código que parece certo e quase sempre está quase certo. O teste é a prova: se a regra é "COMP50 vale a partir de R$ 200", um teste com 200 diz se o código está certo, sem depender de você ler cada linha.

O que um teste **não** garante: que não existe bug. Ele garante que os casos que você testou funcionam. Um caso que ninguém pensou em testar continua podendo quebrar. É por isso que escolher o que testar é a parte difícil.

## Anatomia de um teste

Todo teste tem três passos: **preparar** (os dados de entrada), **agir** (chamar o código) e **conferir** (o resultado é o esperado?).

No [[pytest]], que você já usou nos desafios do M09 e do M10, um teste é uma função que começa com `test_`, e a conferência é um [[assert]]:

```python
from app.carrinho import total_do_carrinho


def test_soma_preco_vezes_quantidade():
    itens = [
        {"preco": 10.0, "quantidade": 2},
        {"preco": 5.5, "quantidade": 1},
    ]

    total = total_do_carrinho(itens)

    assert total == 25.5
```

Se o `assert` for falso, o teste falha, e o pytest mostra o valor que veio e o que era esperado. Rode com `uv run pytest`.

No [[vitest]], o do front, a mesma ideia com outra escrita: `describe` agrupa os testes, `it` é um teste, e `expect` confere.

```ts
import { describe, expect, it } from 'vitest'

import { formatarPreco } from './formatar'

describe('formatarPreco', () => {
  it('usa vírgula e duas casas', () => {
    expect(formatarPreco(2.5)).toBe('R$ 2,50')
  })
})
```

Rode com `npx vitest`. Ele fica olhando os arquivos e roda de novo quando você salva.

Dê nomes que dizem o comportamento: `test_comp50_vale_a_partir_de_200` diz o que quebrou só pelo nome, e `test_desconto_2` não diz nada.

## Tipos de teste

| Tipo | O que testa | Velocidade | Quantos |
|---|---|---|---|
| Unitário | Uma função ou um componente, sozinho | Milissegundos | A maioria |
| Integração | Partes juntas: rota, service e banco | Décimos de segundo | Vários |
| Ponta a ponta | O sistema inteiro, num navegador de verdade | Segundos | Poucos, nos fluxos principais |

O [[teste-unitario|teste unitário]] é o mais barato: rápido, e quando falha, aponta o lugar exato. O [[teste-de-integracao|teste de integração]] pega os erros que só aparecem quando as partes se juntam, como a rota que esqueceu de passar o usuário para o service. O [[teste-ponta-a-ponta|teste ponta a ponta]] abre o navegador, faz login e clica, como uma pessoa. Ele é o mais parecido com o uso real, e também o mais lento e o que mais quebra por motivos bobos, como um botão que mudou de lugar.

## Testando a API

O [[testclient|`TestClient`]] do FastAPI faz requisições para o seu app sem subir o servidor. É um teste de integração: passa pela rota, pelas dependências e pelo service.

```python
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import itens


@pytest.fixture
def cliente():
    itens.limpar()
    with TestClient(app) as c:
        yield c


def test_cria_item(cliente):
    r = cliente.post(
        "/itens",
        json={"nome": "Caneta", "preco": 2.5},
        headers=cabecalho("ana"),
    )
    assert r.status_code == 201
    assert r.json()["nome"] == "Caneta"
```

O `cabecalho("ana")` monta o header `Authorization` com um token de teste da Ana, como no exercício do M10. E a `fixture` prepara algo que vários testes usam. Todo teste que tem um parâmetro `cliente` recebe um cliente novo, com o catálogo vazio. Assim, um teste não depende do que o outro deixou para trás.

Não teste só o 200. Os erros são comportamento também, e são os que mais quebram sem ninguém ver:

```python
def test_preco_negativo_da_422(cliente):
    r = cliente.post(
        "/itens",
        json={"nome": "Caneta", "preco": -1},
        headers=cabecalho("ana"),
    )
    assert r.status_code == 422


def test_item_que_nao_existe_da_404(cliente):
    assert cliente.get("/itens/999").status_code == 404
```

## Testando o front

No front, a [[testing-library|Testing Library]] renderiza um componente num navegador de mentira (o jsdom) e deixa você procurar os elementos como uma pessoa procuraria: pelo texto e pelo papel (botão, título, campo).

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { Contador } from './Contador'

it('soma um a cada clique', async () => {
  render(<Contador />)

  const botao = screen.getByRole('button', {
    name: 'Somar',
  })
  await userEvent.click(botao)
  await userEvent.click(botao)

  expect(screen.getByText('Total: 2'))
    .toBeInTheDocument()
})
```

- `getByRole('button', { name: 'Somar' })` acha o botão pelo que está escrito nele. Se não achar, o teste falha na hora.
- `userEvent.click` clica como uma pessoa, com todos os eventos que um clique de verdade dispara. Ele é assíncrono, por isso o `await`.
- `toBeInTheDocument` confere que o elemento está na tela.

Teste o que a pessoa vê, e não como o componente funciona por dentro. Não confira o valor do `useState`: confira o texto na tela. Assim, se alguém reescrever o componente com um `useReducer`, o teste continua passando, porque para quem usa nada mudou.

## O que testar

Para cada função ou rota, pense em três grupos:

- **O caminho feliz**: o uso normal. `BIXO10` em R$ 100 dá R$ 90.
- **Os erros esperados**: o que precisa ser recusado. Cupom que não existe dá `ValueError`. Sem login dá 401.
- **Os [[caso-de-borda|casos de borda]]**: os valores nos limites, onde os bugs moram. Lista vazia, valor zero, texto vazio, texto gigante, e o valor exato de uma regra: se COMP50 vale "a partir de R$ 200", teste com 200 e com 199,99.

Um teste por comportamento. Um teste que confere cinco coisas, quando falha, não diz qual delas quebrou.

E para toda rota com dono, escreva o teste de segurança: a Bia tenta ver e apagar o item da Ana. É o teste mais importante, e o mais esquecido, porque tudo funciona quando você testa só com um usuário.

## Mock

Às vezes, o código depende de algo que você não controla: uma API externa, a data de hoje, o login. Para testar, troque essa parte por uma versão previsível. Isso é um [[mock]].

No FastAPI, dá para trocar uma dependência inteira:

```python
from app.auth import Usuario, usuario_atual


def test_com_usuario_de_mentira(cliente):
    app.dependency_overrides[usuario_atual] = (
        lambda: Usuario(id="ana", email="a@x.com")
    )
    r = cliente.post(
        "/itens",
        json={"nome": "Caneta", "preco": 2.5},
    )
    assert r.json()["dono_id"] == "ana"
    app.dependency_overrides.clear()
```

No Vitest, o `vi.fn()` cria uma função de mentira que lembra como foi chamada:

```tsx
const aoApagar = vi.fn()
render(<CartaoItem item={item} aoApagar={aoApagar} />)
await userEvent.click(screen.getByText('Apagar'))
expect(aoApagar).toHaveBeenCalledWith(item.id)
```

Use pouco. Cada mock é uma parte do sistema que o teste deixa de conferir. Se você trocar o service inteiro por um mock, o teste da rota passa mesmo com o service quebrado.

## Cobertura

A [[cobertura]] mede quais linhas do código rodaram durante os testes. Ela aponta o que ninguém testou: se o `raise ValueError` nunca rodou, não existe teste para o cupom inválido.

Mas 100% de cobertura não quer dizer teste bom. Uma linha pode rodar sem que nenhum `assert` confira o resultado dela. Este teste cobre a função inteira e não testa nada:

```python
def test_desconto():
    calcular_desconto(200, "COMP50")
```

Um jeito melhor de saber se os testes são bons é o [[teste-de-mutacao|teste de mutação]]: plantar um bug no código, como trocar `>=` por `>`, e ver se algum teste falha. Se todos passam com o código errado, falta teste. É assim que os desafios D3 a D5 deste módulo conferem os seus testes.

## Exemplo comentado

:::exemplo
Os testes do catálogo, em três partes.

**Uma função, com os casos de borda.** O `total_do_carrinho` do M08:

```python
import pytest

from app.carrinho import total_do_carrinho


def test_soma_os_itens():
    itens = [
        {"preco": 10.0, "quantidade": 2},
        {"preco": 5.5, "quantidade": 1},
    ]
    assert total_do_carrinho(itens) == 25.5


def test_carrinho_vazio_da_zero():
    assert total_do_carrinho([]) == 0


def test_quantidade_zero_nao_soma():
    itens = [{"preco": 10.0, "quantidade": 0}]
    assert total_do_carrinho(itens) == 0


def test_centavos_nao_viram_dizima():
    itens = [{"preco": 0.1, "quantidade": 3}]
    total = total_do_carrinho(itens)
    assert total == pytest.approx(0.3)
```

O último pega uma armadilha do Python (e do JS): `0.1 * 3` dá `0.30000000000000004`. O `pytest.approx` compara com uma pequena tolerância.

**Uma rota, com todos os status.** O `DELETE /itens/{id}` do M10:

```python
def test_sem_login_da_401(cliente):
    id = criar_item(cliente, dono="ana")
    r = cliente.delete(f"/itens/{id}")
    assert r.status_code == 401


def test_outra_pessoa_recebe_403(cliente):
    id = criar_item(cliente, dono="ana")
    r = cliente.delete(
        f"/itens/{id}", headers=cabecalho("bia")
    )
    assert r.status_code == 403
    depois = cliente.get(f"/itens/{id}")
    assert depois.status_code == 200


def test_dono_apaga(cliente):
    id = criar_item(cliente, dono="ana")
    r = cliente.delete(
        f"/itens/{id}", headers=cabecalho("ana")
    )
    assert r.status_code == 204
    depois = cliente.get(f"/itens/{id}")
    assert depois.status_code == 404
```

Repare nos `assert` de depois: o 403 só não basta, o item da Ana precisa continuar lá. E o 204 só não basta, o item precisa ter sumido. Sem essa segunda conferência, uma rota que responde 204 e não apaga nada passaria.

**Um componente.** O `CartaoItem`, com o botão de favoritar:

```tsx
it('mostra Favoritado depois do clique', async () => {
  render(<CartaoItem nome="Caneta" preco={2.5} />)

  await userEvent.click(
    screen.getByRole('button', { name: 'Favoritar' }),
  )

  expect(
    screen.getByRole('button', { name: 'Favoritado' }),
  ).toBeInTheDocument()
})
```

O teste não sabe que existe um `useState` lá dentro. Ele faz o que a pessoa faz e confere o que ela vê.
:::

## Cuidado de segurança

:::seguranca
Os testes de segurança são os mais importantes, e os mais esquecidos: o usuário A não pode ver, mudar nem apagar dado do usuário B. Escreva esse teste sempre que criar uma rota com dono, e ele protege a rota para sempre, mesmo quando alguém mexer nela daqui a um ano.

Testes nunca usam chave, senha ou banco de produção. Use tokens assinados com uma chave de teste, como nos exercícios, e um banco só para os testes. Um teste que apaga itens, rodando contra a produção, apaga itens de verdade.
:::
