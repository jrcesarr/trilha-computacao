---
id: nucleo.M12
titulo: Banco de dados
trilha: nucleo
ordem: 12
semana: "2º bim · S1"
duracao_min: 210
termos: [banco-relacional, tabela, chave-primaria, chave-estrangeira, relacao, tabela-de-juncao, sql, join, restricao, indice, transacao, supabase, service-role, orm, sqlalchemy, sessao-do-banco, migration, alembic, injecao-de-sql]
---

Ao final deste módulo, você vai conseguir:

1. Explicar por que usar um banco relacional, e não um arquivo JSON.
2. Modelar tabelas com chave primária, chave estrangeira e relações 1:N e N:N.
3. Escrever SQL básico: `SELECT`, `WHERE`, `JOIN`, `INSERT`, `UPDATE`, `DELETE`, `ORDER BY` e `GROUP BY`.
4. Escolher os tipos certos, principalmente para dinheiro e data.
5. Explicar o que é uma transação, e quando ela é necessária.
6. Ligar o FastAPI ao Postgres com SQLAlchemy e versionar o esquema com migrations do Alembic.

## Por que um banco

Até agora, a API guardou os itens num dicionário em memória. Reiniciou o servidor, sumiu tudo. Dava para salvar num arquivo JSON, mas pense no que um sistema de verdade precisa:

- **Sobreviver**: os dados continuam lá depois de reiniciar, de cair a luz, de publicar uma versão nova.
- **Consultar rápido**: achar os pedidos da Ana entre um milhão, sem ler o arquivo inteiro.
- **Ficar consistente**: duas pessoas comprando o último item ao mesmo tempo não podem ficar as duas com ele.

Um [[banco-relacional|banco relacional]] faz as três coisas. Na Comp, o banco é o Postgres, que vem pronto no Supabase.

## Tabelas e chaves

O banco guarda os dados em [[tabela|tabelas]]. Cada **linha** é um registro (um item), e cada **coluna** é um campo, com um tipo fixo (todos os preços são números).

| id | nome | preco | dono_id |
|---|---|---|---|
| 1 | Caneta | 2.50 | 1 |
| 2 | Caderno | 24.90 | 1 |
| 3 | Mochila | 149.00 | 2 |

A [[chave-primaria|chave primária]] é a coluna que identifica cada linha, sem repetir: aqui, o `id`. É ela que vai na URL, em `/itens/3`.

A [[chave-estrangeira|chave estrangeira]] liga uma tabela a outra. O `dono_id` guarda o `id` de uma linha da tabela `usuarios`, e o banco confere: não deixa criar um item com `dono_id = 99` se o usuário 99 não existe, nem apagar um usuário que ainda tem itens.

Para o id, há duas escolhas comuns. Um número sequencial (1, 2, 3) é curto e fácil de ler. Um UUID (`3f6c2a9e-0b1d-...`) é gerado em qualquer lugar sem conflito, e não deixa ninguém adivinhar quantos registros existem nem o id do próximo. O Supabase Auth usa UUID para os usuários.

## Relações e modelagem

Entre duas tabelas, existem três tipos de [[relacao|relação]]:

| Relação | Exemplo | Como fica |
|---|---|---|
| 1:1 | Usuário e perfil | A chave estrangeira em uma das tabelas, sem repetir |
| 1:N | Cliente e pedidos | A chave estrangeira do lado "N": `pedidos.cliente_id` |
| N:N | Pedidos e produtos | Uma terceira tabela, com as duas chaves |

O 1:N é o mais comum: um cliente tem vários pedidos, e cada pedido é de um cliente só. A chave fica no pedido, porque cada pedido aponta para um cliente.

No N:N, um pedido tem vários produtos, e um produto aparece em vários pedidos. Não cabe numa coluna. A solução é a [[tabela-de-juncao|tabela de junção]], em que cada linha liga um pedido a um produto, e ainda guarda o que é da ligação, como a quantidade:

```
clientes          pedidos
  id  <-----------  cliente_id
  nome              id  <---------+
  cidade            criado_em     |
                                  |
produtos          itens_pedido    |
  id  <-----------  produto_id    |
  nome              pedido_id ----+
  preco             quantidade
```

Do desenho para o SQL:

```sql
CREATE TABLE clientes (
  id     integer PRIMARY KEY,
  nome   text NOT NULL,
  cidade text NOT NULL
);

CREATE TABLE pedidos (
  id         integer PRIMARY KEY,
  cliente_id integer NOT NULL REFERENCES clientes(id),
  criado_em  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE itens_pedido (
  pedido_id  integer REFERENCES pedidos(id),
  produto_id integer REFERENCES produtos(id),
  quantidade integer NOT NULL CHECK (quantidade > 0),
  PRIMARY KEY (pedido_id, produto_id)
);
```

A chave primária de `itens_pedido` são as duas colunas juntas: o mesmo produto não aparece duas vezes no mesmo pedido.

## SQL

O [[sql|SQL]] é a linguagem para conversar com o banco. Os comandos que você mais vai usar:

| Comando | Para quê |
|---|---|
| `SELECT nome, preco FROM produtos` | Ler colunas de uma tabela |
| `WHERE preco > 100` | Filtrar as linhas |
| `ORDER BY preco DESC` | Ordenar (DESC é do maior para o menor) |
| `INSERT INTO clientes (nome, cidade) VALUES (...)` | Criar uma linha |
| `UPDATE produtos SET preco = 3 WHERE id = 1` | Mudar linhas |
| `DELETE FROM pedidos WHERE id = 4` | Apagar linhas |
| `GROUP BY cliente_id` | Juntar as linhas em grupos, para contar ou somar |

Juntando alguns:

```sql
SELECT nome, preco
FROM produtos
WHERE categoria = 'papelaria'
ORDER BY preco;
```

O [[join|`JOIN`]] junta duas tabelas pela chave. Para listar cada pedido com o nome do cliente:

```sql
SELECT pedidos.id, clientes.nome
FROM pedidos
JOIN clientes ON clientes.id = pedidos.cliente_id;
```

Para cada pedido, o banco acha a linha de `clientes` cujo `id` é o `cliente_id` do pedido, e junta as duas. Um cliente sem pedido não aparece, porque não tem par.

O `GROUP BY` com uma função de agregação (`count`, `sum`, `avg`, `max`) resume os grupos:

```sql
SELECT clientes.nome, count(*) AS pedidos
FROM pedidos
JOIN clientes ON clientes.id = pedidos.cliente_id
GROUP BY clientes.nome
ORDER BY pedidos DESC;
```

:::atencao
`UPDATE` e `DELETE` sem `WHERE` valem para **todas** as linhas. `DELETE FROM pedidos` apaga todos os pedidos, sem perguntar. Antes de rodar um, rode o `SELECT` com o mesmo `WHERE` e confira quais linhas vão mudar.
:::

## Tipos certos

| Dado | Tipo no Postgres | Por quê |
|---|---|---|
| Nome, e-mail, descrição | `text` | Texto de qualquer tamanho |
| Quantidade, idade | `integer` | Número inteiro |
| Ativo, pago | `boolean` | Verdadeiro ou falso |
| Dinheiro | `numeric(12,2)` | Exato, com 2 casas |
| Data e hora | `timestamptz` | Guarda o fuso, sem confusão de horário |
| Só a data (um prazo) | `date` | Dia, mês e ano |
| Id gerado | `uuid` ou `integer` | Ver "Tabelas e chaves" |

Dinheiro nunca é `float`. O `float` guarda os números em binário, e alguns decimais não cabem exatos: `0.1 + 0.2` dá `0.30000000000000004`. Somando milhares de pedidos, os centavos errados aparecem no relatório. O `numeric` guarda o número exato. Outra saída é guardar centavos num `integer` (R$ 2,50 vira 250).

As [[restricao|restrições]] fazem o banco recusar dado errado, mesmo que o código deixe passar:

- `NOT NULL`: a coluna é obrigatória.
- `UNIQUE`: o valor não repete, como o e-mail.
- `CHECK (quantidade > 0)`: uma regra sobre o valor.

A validação do Pydantic protege a API. A restrição protege o banco de todo o resto: um script, uma migration, um colega no editor SQL.

## Índices

Para achar os pedidos do cliente 7, sem ajuda, o banco lê a tabela inteira. Com um [[indice|índice]] em `cliente_id`, ele vai direto, como você usa o índice de um livro em vez de folhear tudo.

```sql
CREATE INDEX ix_pedidos_cliente ON pedidos (cliente_id);
```

O custo: o índice ocupa espaço, e cada `INSERT` fica um pouco mais lento, porque o índice também é atualizado. Crie índice nas colunas que aparecem muito em `WHERE` e `JOIN`, como as chaves estrangeiras. A chave primária e as colunas `UNIQUE` já ganham índice sozinhas.

## Transações

Uma [[transacao|transação]] é um grupo de comandos que acontece inteiro, ou não acontece. Transferir R$ 100 da conta da Ana para a da Bia são dois comandos:

```sql
BEGIN;
UPDATE contas SET saldo = saldo - 100 WHERE id = 1;
UPDATE contas SET saldo = saldo + 100 WHERE id = 2;
COMMIT;
```

Se o servidor cair entre os dois `UPDATE`, sem transação, os R$ 100 somem: saíram da Ana e não chegaram na Bia. Com transação, o banco só grava no `COMMIT`. Se algo der errado antes, o `ROLLBACK` (ou a queda) desfaz tudo, como se nada tivesse começado.

Use transação sempre que mais de um comando precisa acontecer junto: criar o pedido e baixar o estoque, apagar o usuário e os itens dele.

## Supabase

O [[supabase|Supabase]] é um Postgres com um painel, um editor SQL, a autenticação do M10 e uma API pronta. Use o editor SQL do painel para explorar e testar consultas.

Na Comp, o front fala com o back, e só o back fala com o banco. Assim, toda regra de negócio e de permissão fica num lugar só, a API, e o banco não fica exposto na internet com as regras espalhadas.

O back conecta com o endereço de conexão do painel (em **Connect**), que leva a senha do banco. Ela fica no `.env`. E a chave [[service-role|`service_role`]] (nas versões novas, `sb_secret_...`) é a chave mestra do projeto: passa por cima de todas as permissões. Ela nunca vai para o front, nem para o Git.

## SQLAlchemy e Alembic

Escrever SQL à mão em cada rota é repetitivo, e fácil de errar. Um [[orm|ORM]] deixa você descrever as tabelas como classes Python e consultar com Python. Na Comp, o ORM é o [[sqlalchemy|SQLAlchemy]]:

```python
from decimal import Decimal

from sqlalchemy import ForeignKey, Numeric, String
from sqlalchemy.orm import (
    DeclarativeBase, Mapped, mapped_column,
)


class Base(DeclarativeBase):
    pass


class Item(Base):
    __tablename__ = "itens"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(80))
    preco: Mapped[Decimal] = mapped_column(
        Numeric(12, 2)
    )
    dono_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id"), index=True
    )
```

Cada requisição usa uma [[sessao-do-banco|sessão]], que é a conversa com o banco daquela requisição, com a transação dela. Uma dependência (o `Depends` do M09) abre a sessão e fecha no fim:

```python
engine = create_engine(DATABASE_URL)
SessaoLocal = sessionmaker(engine)


def sessao():
    with SessaoLocal() as s:
        yield s


@router.get("/itens/{id}", response_model=ItemPublico)
def buscar_item(
    id: int,
    db: Annotated[Session, Depends(sessao)],
):
    item = db.get(Item, id)
    if item is None:
        raise HTTPException(404, "Item não encontrado")
    return item
```

E para criar:

```python
item = Item(nome="Caneta", preco=Decimal("2.50"))
db.add(item)
db.commit()  # grava, numa transação
```

### Migrations

O código muda: hoje o item ganha um `prazo`, amanhã uma `categoria`. O banco de cada pessoa, e o de produção, precisa mudar junto, do mesmo jeito. Uma [[migration]] é um arquivo com a mudança do esquema, que vai para o Git como um commit do banco. O [[alembic|Alembic]] cria e aplica as migrations:

```
$ uv run alembic revision --autogenerate \
    -m "prazo em itens"
$ uv run alembic upgrade head
$ uv run alembic downgrade -1
```

- `revision --autogenerate` compara os modelos com o banco e escreve a migration. **Leia** o arquivo antes de aplicar: ele acerta quase sempre, e não sempre.
- `upgrade head` aplica todas as que faltam.
- `downgrade -1` desfaz a última.

A migration gerada tem as duas direções:

```python
def upgrade() -> None:
    op.add_column(
        "itens",
        sa.Column("prazo", sa.Date(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("itens", "prazo")
```

Nunca altere o banco de produção à mão, pelo painel. A mudança não fica registrada, os outros bancos ficam diferentes, e a próxima migration pode quebrar.

## Exemplo comentado

:::exemplo
O catálogo ganha banco. Os modelos `Usuario` e `Item` (o da seção anterior) viram a primeira migration:

```
$ uv run alembic revision --autogenerate \
    -m "usuarios e itens"
$ uv run alembic upgrade head
```

A rota de criar passa a gravar no banco, com o dono vindo do token, como no M10:

```python
@router.post(
    "", response_model=ItemPublico, status_code=201
)
def criar_item(
    dados: ItemCriar,
    usuario: Annotated[Usuario, Depends(usuario_atual)],
    db: Annotated[Session, Depends(sessao)],
):
    item = Item(
        **dados.model_dump(), dono_id=usuario.id
    )
    db.add(item)
    db.commit()
    db.refresh(item)  # lê o id que o banco gerou
    return item
```

E a listagem traz o nome do dono, com um `JOIN`:

```python
@router.get("", response_model=list[ItemComDono])
def listar_itens(
    db: Annotated[Session, Depends(sessao)],
):
    consulta = (
        select(
            Item.id,
            Item.nome,
            Item.preco,
            Usuario.nome.label("dono"),
        )
        .join(Usuario, Item.dono_id == Usuario.id)
        .order_by(Item.id)
    )
    return [l._asdict() for l in db.execute(consulta)]
```

O SQLAlchemy escreve o SQL que você viu na seção de `JOIN`. Para ver, crie o `engine` com `echo=True`: cada consulta aparece no terminal.

E o service do M09, que guardava tudo num dicionário, foi o único lugar que mudou. As rotas continuam recebendo e respondendo do mesmo jeito.
:::

## Cuidado de segurança

:::seguranca
A [[injecao-de-sql|injeção de SQL]] acontece quando o SQL é montado juntando texto do usuário:

```python
sql = f"SELECT * FROM itens WHERE nome = '{nome}'"
```

Se alguém busca pelo nome `x' OR '1'='1`, o SQL vira `WHERE nome = 'x' OR '1'='1'`, que é verdade para toda linha. Com `'; DELETE FROM itens; --`, apaga a tabela. Use sempre parâmetros, e o banco trata o texto como valor, nunca como comando:

```python
db.execute(
    text("SELECT * FROM itens WHERE nome = :nome"),
    {"nome": nome},
)
```

Com o ORM (`select(Item).where(Item.nome == nome)`), isso já acontece sozinho.

A senha do banco fica em variável de ambiente, e a chave `service_role` nunca sai do back. E antes de uma migration que apaga coluna ou tabela, faça backup: o `downgrade` recria a coluna, mas não os dados que estavam nela.
:::
