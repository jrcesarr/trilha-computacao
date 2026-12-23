---
id: nucleo.M16
titulo: Integrações
trilha: nucleo
ordem: 16
semana: "2º bim · S4"
duracao_min: 180
termos: [integracao, api-de-terceiros, chave-de-api, timeout, rate-limit, nova-tentativa, webhook, tunel, hmac, idempotencia, sandbox, fila, gateway-de-pagamento, email-transacional]
---

Ao final deste módulo, você vai conseguir:

1. Chamar uma API de terceiros pelo back, com timeout e tratamento de erro.
2. Explicar por que a chave da API externa fica só no back.
3. Explicar o que é um webhook e receber um com segurança, conferindo a assinatura.
4. Explicar idempotência e tratar o mesmo evento chegando duas vezes.
5. Explicar quando usar uma rotina agendada ou uma fila, em vez de fazer tudo na requisição.
6. Descrever o fluxo de um pagamento em sandbox, do pedido à confirmação pelo webhook.

## Por que integrar

Ninguém constrói do zero um sistema de pagamento, um envio de e-mail ou o WhatsApp. Uma boa parte dos projetos da Comp é ligar o sistema do cliente a serviços que já existem: cobrar pelo Mercado Pago, mandar a confirmação por e-mail, avisar pelo WhatsApp.

Cada ligação dessas é uma [[integracao|integração]]. O seu sistema conversa com uma [[api-de-terceiros|API de terceiros]], que você não controla: ela pode demorar, cair, mudar o formato, ou limitar quantos pedidos você faz. Este módulo é sobre fazer isso funcionar mesmo quando o outro lado falha.

## Chamando uma API externa

No back, a chamada é feita com o `httpx`, a mesma biblioteca dos testes do M11:

```python
import httpx

def calcular_frete(cep: str) -> float:
    r = httpx.get(
        "https://frete.exemplo.com.br/frete",
        params={"cep": cep},
        headers={"Authorization": f"Bearer {CHAVE}"},
        timeout=5,
    )
    r.raise_for_status()
    return r.json()["valor"]
```

Quatro cuidados que valem para qualquer API:

- **Sempre com [[timeout]].** Sem ele, se a API travar, a sua rota espera junto, e quem está comprando fica olhando para uma tela carregando. O `httpx` tem um padrão de 5 segundos, mas deixe explícito: outras bibliotecas, como o `requests`, não têm nenhum.
- **Confira o status.** Um 500 da API não levanta erro sozinho: o `raise_for_status()` faz isso. Sem ele, o código tenta ler um `valor` que não veio.
- **Trate o erro de rede.** A conexão pode cair no meio. O `httpx` levanta um `httpx.HTTPError`, que você transforma num erro seu, como `FreteIndisponivel`, e a rota responde 503 com uma mensagem que faz sentido para o usuário.
- **A documentação da API é a fonte da verdade.** O formato do pedido, os campos da resposta, os erros possíveis e os limites estão lá. Não adivinhe, e não confie no que uma IA diz sobre ela sem conferir.

### Limite de pedidos e nova tentativa

Quase toda API tem um [[rate-limit|limite de pedidos]]: passou de tantos por minuto, ela responde 429, Too Many Requests, e muitas vezes manda o cabeçalho `Retry-After`, com quantos segundos esperar.

Alguns erros passam sozinhos: o 429, depois de esperar, e o 500 ou o 503, que costumam ser uma falha passageira do outro lado. Para esses, vale uma [[nova-tentativa|nova tentativa]], com um limite:

```python
for tentativa in range(1, 4):
    r = cliente.get(url, timeout=5)
    if r.status_code == 429 and tentativa < 3:
        time.sleep(int(r.headers.get("Retry-After", 1)))
        continue
    if r.status_code >= 500 and tentativa < 3:
        continue
    break
```

Sem o limite, uma API fora do ar prende a sua rota tentando para sempre. E um 400 ou um 404 não melhoram tentando de novo: o erro é do pedido, então não repita.

## A chave fica no back

Para usar a API, o serviço dá uma [[chave-de-api|chave de API]], que identifica a sua conta. Tudo o que é feito com ela é cobrado de você.

```
Certo:
navegador -> sua API -> serviço externo
              (a chave fica aqui, no .env)

Errado:
navegador -> serviço externo
(a chave vai junto no código do front)
```

Tudo o que está no front vai para o navegador de quem abre o site: o `.js` do build, as variáveis `VITE_`, tudo. Qualquer um abre o DevTools, copia a chave e usa na sua conta: manda mil e-mails, cria cobranças, gasta o seu crédito.

Por isso, o front chama a sua API, e a sua API chama o serviço com a chave, que fica no `.env` do servidor. Use uma chave para cada ambiente: a de teste na sua máquina e no CI, e a de produção só no servidor.

## Isolando a integração

O código que fala com o serviço externo fica num módulo só, como `app/servicos/pagamento.py`. O resto do app chama funções com nomes do seu negócio, como `criar_cobranca(pedido)`, e não sabe nada da URL, do formato do JSON ou da chave.

Assim, quando o serviço muda a API, ou quando o cliente troca de serviço, você muda um arquivo. E nos testes, você troca esse módulo por um de mentira, sem chamar o serviço de verdade.

## Webhook

Para saber se um pagamento foi aprovado, o seu sistema poderia perguntar ao serviço a cada minuto. Em vez disso, o serviço avisa: quando algo acontece, ele chama uma rota da sua API. Essa chamada é o [[webhook]].

```
1. A sua API cria a cobrança no serviço.
2. O usuário paga, na página do serviço.
3. O serviço chama POST /webhooks/pagamento
   na sua API, avisando: aprovado.
4. A sua API marca o pedido como pago.
```

Você cadastra a URL da rota no painel do serviço. Para testar com a API rodando na sua máquina, o serviço precisa alcançar o seu `localhost`. Um [[tunel|túnel]], como o do `ngrok` ou do `cloudflared`, cria um endereço público temporário que repassa para a sua máquina.

### Confiando no webhook

A rota do webhook é pública: o serviço precisa chamar, então qualquer um também consegue. Se ela marca o pedido como pago só porque chegou um JSON dizendo "aprovado", qualquer um compra de graça com um `curl`.

A defesa é a assinatura. O serviço e você combinam um segredo, que fica no `.env`. A cada webhook, o serviço calcula um [[hmac|HMAC]] do corpo com esse segredo e manda no cabeçalho. Você calcula de novo, do seu lado, e compara:

```python
corpo = await request.body()
esperada = hmac.new(
    SEGREDO, corpo, hashlib.sha256
).hexdigest()
if not hmac.compare_digest(assinatura, esperada):
    raise HTTPException(401, "assinatura inválida")
evento = json.loads(corpo)
```

Três detalhes que fazem diferença:

- A assinatura é do **corpo exato que chegou**, em bytes. Se você ler o JSON e montar de novo, um espaço a mais muda tudo, e a conta não bate.
- O `hmac.compare_digest` compara sempre no mesmo tempo. Um `==` para no primeiro caractere diferente, e medindo o tempo da resposta, um atacante descobre a assinatura aos poucos.
- Sem o segredo, ninguém gera uma assinatura válida, nem trocando um número no corpo de um webhook verdadeiro.

Cada serviço tem o seu formato. No Mercado Pago, por exemplo, o cabeçalho `x-signature` traz um horário e a assinatura, e o que é assinado inclui o id do pagamento e o horário. A ideia é sempre essa: confira na documentação o que entra na conta.

Para ficar ainda mais seguro, depois de conferir a assinatura, consulte o pagamento na API do serviço, pelo id, e use o status que ela devolve.

## Idempotência

O serviço manda o webhook e espera um 200. Se a sua API demorou, caiu, ou a resposta se perdeu no caminho, ele manda de novo. E às vezes manda duas vezes mesmo com tudo certo. O mesmo evento pode chegar duas, três ou mais vezes.

Sem cuidado, cada entrega marca o pedido como pago de novo e manda mais um e-mail de confirmação. Se o evento fosse "creditar saldo", o usuário ganharia o triplo.

A [[idempotencia|idempotência]] é processar o mesmo evento várias vezes com o mesmo resultado de uma vez só. O jeito confiável é deixar o banco garantir, com uma tabela de eventos já processados em que o id do evento é `UNIQUE`:

```python
try:
    db.add(EventoProcessado(id=evento["id"]))
    db.flush()
except IntegrityError:
    db.rollback()
    return {"status": "já processado"}

pedido.status = "pago"
db.commit()
enviar_confirmacao(pedido)
```

O repetido bate no `UNIQUE`, e a rota responde 200 sem fazer nada. Responde 200 mesmo, e não um erro: com erro, o serviço achava que não entregou e mandava de novo.

Por que não fazer um `SELECT` antes, para ver se o evento já existe? Porque duas entregas podem chegar ao mesmo tempo, as duas fazem o `SELECT`, as duas não acham nada, e as duas processam. O `UNIQUE` não tem essa brecha: só uma das duas consegue gravar. E como o evento e o pedido pago entram na mesma [[transacao|transação]] do M12, ou os dois ficam, ou nenhum.

## Fora da requisição

Mandar um e-mail ou uma mensagem de WhatsApp pode demorar alguns segundos, ou falhar porque o serviço está fora. Se isso acontece dentro da rota, quem espera é o usuário, ou o webhook, que estoura o tempo e é mandado de novo.

Duas saídas, da mais simples para a mais robusta:

- Uma rotina agendada, com o cron do M14. A rota só grava "e-mail pendente" no banco. A cada minuto, um script manda os pendentes e marca como enviados. Se o serviço estiver fora, eles ficam para a próxima rodada.
- Uma [[fila]]. A rota coloca uma tarefa na fila e responde na hora. Um processo separado, o worker, pega as tarefas e executa, com nova tentativa se falhar. Para os projetos da Comp, uma tabela no banco faz o papel de fila: só se troca por uma ferramenta própria quando o volume pede.

Em qualquer das duas, o que importa é que a resposta ao usuário não depende do serviço externo estar no ar.

## Os três serviços

| | Pagamento | E-mail | WhatsApp |
|---|---|---|---|
| Exemplo | Mercado Pago | Resend | Cloud API da Meta |
| O que faz | Cobra e avisa pelo webhook | Manda e-mails a partir de um modelo | Manda mensagens a partir de modelos aprovados |
| Conta | Do cliente | Do cliente, com o domínio dele | Do cliente, com um número e a empresa verificados |
| Teste | [[sandbox|Sandbox]], com cartões de teste | Envio para o seu próprio e-mail | Número de teste da Meta |
| Custo | Uma taxa por venda | Grátis até um limite, depois por e-mail | Por conversa, conforme o tipo |

O [[gateway-de-pagamento|gateway de pagamento]] é quem conversa com os bancos e as bandeiras por você. O sandbox dele é um ambiente de teste, com credenciais e cartões de mentira: nada é cobrado de verdade. Desenvolva sempre no sandbox, e só troque para as credenciais de produção no servidor.

O [[email-transacional|e-mail transacional]] é o que o sistema manda por causa de algo que a pessoa fez: a confirmação do pedido, a troca de senha. É diferente de e-mail de marketing, e o serviço cobra e entrega de outro jeito.

No WhatsApp, a primeira mensagem para alguém tem de ser um modelo aprovado pela Meta, e cada conversa tem um custo, que muda conforme o tipo: marketing custa mais que um aviso de pedido. Antes de prometer ao cliente "a gente avisa por WhatsApp", faça a conta. Os valores mudam: confira sempre na página de preços de cada serviço.

## Exemplo comentado

:::exemplo
O catálogo ganha um botão "comprar". O fluxo completo, do clique ao e-mail:

**1. O pedido.** O front chama `POST /pedidos` com o id do item, e só isso. O back busca o item no banco, pega o preço de lá, cria o pedido como `aguardando` e chama o serviço de pagamento:

```python
@router.post("/pedidos")
def comprar(dados: NovoPedido, db: Sessao,
            usuario: UsuarioAtual):
    item = db.get(Item, dados.item_id)
    if item is None:
        raise HTTPException(404, "item não encontrado")
    pedido = Pedido(item=item, usuario_id=usuario.id,
                    valor=item.preco)
    db.add(pedido)
    db.commit()
    url = pagamento.criar_cobranca(pedido)
    return {"pagar_em": url}
```

O `pagamento.criar_cobranca` fica em `app/servicos/pagamento.py`. Ele chama o sandbox com a chave de teste, com timeout, e devolve o link da página de pagamento.

**2. O pagamento.** O front manda o usuário para o link. Ele paga com um cartão de teste, na página do serviço, e volta para o site.

**3. O webhook.** O serviço chama `POST /webhooks/pagamento`. A rota confere a assinatura com o segredo do `.env`, consulta o pagamento pelo id na API do serviço, grava o evento na tabela de processados e marca o pedido como `pago`, tudo numa transação.

**4. O e-mail.** Com o commit feito, a rota grava um e-mail pendente. A rotina do cron, a cada minuto, manda a confirmação pelo serviço de e-mail e marca como enviado.

Se o webhook chegar de novo, o evento já está na tabela, e nada acontece. Se alguém mandar um webhook falso, a assinatura não bate, e a rota responde 401.
:::

## Cuidado de segurança

:::seguranca
A chave de API fica só no back, numa variável de ambiente, nunca no front nem no Git. Use uma chave para cada ambiente, teste e produção, e troque a chave na hora se ela vazar.

Webhook sem conferir a assinatura deixa qualquer um marcar um pedido como pago. Confira sempre, com `hmac.compare_digest`, sobre o corpo exato que chegou.

Não confie em nenhum valor de dinheiro que vem do front. O preço é sempre o do banco: o front manda qual item, e o back decide quanto custa.

Dados pessoais enviados a terceiros, como o telefone e o e-mail, precisam de um motivo, e vão no mínimo necessário. Pela LGPD, a pessoa precisa saber para quem os dados dela vão e por quê.
:::
