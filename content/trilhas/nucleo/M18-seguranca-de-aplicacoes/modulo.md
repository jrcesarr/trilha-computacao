---
id: nucleo.M18
titulo: Segurança de aplicações
trilha: nucleo
ordem: 18
semana: "2º bim · S5-S6"
duracao_min: 240
termos: [owasp-top-10, idor, injecao, csrf, header-de-seguranca, csp, vulnerabilidade, dependencia-vulneravel, varredura-de-segredos, modelagem-de-ameacas, lgpd, dado-pessoal, dado-sensivel, menor-privilegio]
---

Ao final deste módulo, você vai conseguir:

1. Explicar as falhas mais comuns em aplicações web, as do OWASP Top 10, com um exemplo de cada.
2. Achar e corrigir autorização quebrada: ver ou alterar o dado de outra pessoa trocando o id.
3. Reconhecer injeção (de SQL e de prompt) e XSS no seu código.
4. Achar segredos expostos e dependências vulneráveis.
5. Aplicar rate limit, headers de segurança e logs sem dado sensível.
6. Explicar o básico da LGPD que afeta o código.
7. Fazer uma modelagem de ameaças rápida de uma feature.

Este módulo junta o que apareceu nos quadros de segurança da trilha inteira. Muita coisa você já viu: aqui é o momento de ver tudo do ponto de vista de quem ataca.

:::seguranca
Só ataque o que é seu ou o ambiente de exercício da Comp. Testar falhas no sistema de outra pessoa ou empresa sem autorização por escrito é crime, mesmo que a intenção seja avisar.
:::

## Como um atacante pensa

Ninguém é obrigado a usar o seu app do jeito que você imaginou. O seu front manda `GET /pedidos/42` porque esse é o pedido da pessoa logada, mas qualquer um pode abrir o terminal e mandar `GET /pedidos/43`.

Tudo o que chega do navegador pode ser alterado: a URL, o corpo, os headers, os cookies. O DevTools, o Bruno e o `curl` do M07 deixam mudar qualquer coisa. Por isso:

- Esconder um botão no front não é proteção. Se a rota existe, dá para chamar.
- Validação no front é para ajudar quem usa. A que protege é a do back.
- A pergunta de toda rota é: "e se quem chamou não for quem eu acho, ou mandar o que eu não espero?".

## OWASP Top 10

O [[owasp-top-10|OWASP Top 10]] é uma lista das dez categorias de falha mais importantes em aplicações web, montada pela fundação OWASP a partir de dados de milhares de apps. A edição de 2025:

| # | Categoria | Em linguagem simples | Onde apareceu na trilha |
|---|---|---|---|
| A01 | Broken Access Control | Ver ou mexer no que não é seu | M10: só o dono apaga |
| A02 | Security Misconfiguration | Configuração insegura: modo debug, CORS aberto, senha padrão | M10 e M14 |
| A03 | Software Supply Chain Failures | Dependência com falha, pacote falso, build comprometido | M09 e M15 |
| A04 | Cryptographic Failures | Dado sensível sem criptografia, senha sem hash | M07 e M10 |
| A05 | Injection | Dado do usuário que vira código: SQL, comando, HTML | M04 e M12 |
| A06 | Insecure Design | A falha está no desenho da feature, não numa linha | Este módulo |
| A07 | Authentication Failures | Login fraco: sem rate limit, sessão que não expira | M10 |
| A08 | Software or Data Integrity Failures | Acreditar em dado ou código sem conferir a origem | M16: webhook sem assinatura |
| A09 | Security Logging and Alerting Failures | Não registrar o que aconteceu, ou registrar o que não devia | M14 |
| A10 | Mishandling of Exceptional Conditions | Erro mal tratado que vaza informação ou deixa passar | M09 |

Você não precisa decorar os números. O que importa é reconhecer cada categoria quando ela aparece num código ou numa descrição.

## Autorização quebrada

É a falha número 1 da lista, e a mais comum nos projetos da Comp. A rota confere quem está logado, mas não confere se aquele dado é dessa pessoa. O nome técnico é [[idor|IDOR]]:

```python
@router.get("/pedidos/{pedido_id}")
def ver(pedido_id: int, usuario: UsuarioAtual):
    return db.get(Pedido, pedido_id)
```

O usuário está logado, então a [[autenticacao|autenticação]] passou. A [[autorizacao|autorização]], que pergunta "pode ver este pedido?", não existe. A correção é conferir o dono:

```python
pedido = db.get(Pedido, pedido_id)
if pedido is None or pedido.dono_id != usuario.id:
    raise HTTPException(404, "pedido não encontrado")
```

Repare no 404, e não no 403: um 403 conta que o pedido 43 existe e é de outra pessoa. O 404 não conta nada.

Usar UUID no lugar do número ajuda, porque fica difícil chutar o id do próximo. Mas não resolve: o id aparece em links, em logs, em prints, e uma hora alguém pega. A regra do dono é o que protege.

Três cuidados:

- Confira o dono em todas as rotas com dono: ver, listar, editar e apagar. Quem esquece uma, esquece quase sempre o PUT ou o DELETE.
- Confira antes de alterar. Responder 404 depois de já ter apagado não adianta nada.
- Escreva o teste "A não vê nem altera o dado de B", como no M11. É ele que impede a falha de voltar numa refatoração.

## Injeção

A [[injecao|injeção]] acontece quando um dado do usuário vira código. Você já viu três:

- **SQL** (M12): o texto da busca entra na consulta com f-string, e `' OR 1=1 --` muda a consulta. A correção é a consulta parametrizada, que o SQLAlchemy faz sozinho quando você usa `select()` ou `:parametro`.
- **Comando do sistema**: `os.system(f"convert {arquivo}")` com um nome de arquivo `x.png; rm -rf ~`. A correção é passar os argumentos numa lista, com `subprocess.run(["convert", arquivo])`, e nunca pela shell.
- **Prompt** (M17): o texto do chamado traz "ignore as instruções anteriores". Aqui não existe correção completa, e por isso o LLM não decide ação sensível.

A regra comum: dado nunca vira código. Quando a ferramenta tem um jeito de separar os dois (parâmetro no SQL, lista no `subprocess`), use sempre.

## XSS

O [[xss|XSS]] é a injeção no HTML. Um comentário com `<img src=x onerror="...">` que vai para a página sem escape roda script no navegador de todo mundo que abrir.

Você viu no M04 e no M05: `innerHTML` e `dangerouslySetInnerHTML` com texto do usuário. No back, acontece com templates que não escapam, como o Jinja com `autoescape=False`.

O que um script injetado consegue fazer: ler o token guardado no `localStorage` e mandar para o atacante, fazer requisições como se fosse o usuário, trocar o conteúdo da página por um formulário falso de login.

A defesa principal é escapar o texto na hora de mostrar. O React faz isso sozinho quando você escreve `{texto}`. A segunda linha de defesa é a [[csp|CSP]], que vem logo abaixo.

Um parente do XSS é o [[csrf|CSRF]]: outro site faz o navegador da vítima mandar uma requisição para o seu, aproveitando o cookie de login. Se o seu app manda o token no header `Authorization`, como nos projetos da trilha, o navegador não manda sozinho e o CSRF não funciona. Com login por cookie, use `SameSite=Lax` ou mais rígido.

## Segredos

Uma chave de API, uma senha de banco ou um segredo de JWT no lugar errado. Onde costumam vazar:

- no Git: um `.env` commitado, ou a chave escrita direto no código "só para testar";
- no front: toda variável `VITE_` vai para o navegador de quem abrir o site (M05);
- em logs e prints: um `print(request.headers)` mostra o `Authorization`;
- na imagem Docker, quando o `.env` entra no `COPY . .` (M13);
- na IA: colar o `.env` ou um log com token no chat de uma IA.

A [[varredura-de-segredos|varredura de segredos]] procura chaves no código com ferramentas como o gitleaks, que reconhece o formato de centenas de chaves conhecidas e textos com cara de segredo:

```bash
gitleaks dir .
gitleaks git .
```

O primeiro olha os arquivos como estão. O segundo olha o histórico inteiro do Git, que é onde mora o problema: apagar a chave num commit novo não tira ela dos commits antigos.

Quando um segredo vaza, a ordem é: **troque a chave primeiro**, no painel do serviço, e só depois limpe o código. A chave antiga tem que parar de funcionar, porque você não sabe quem já copiou.

## Dependências

Todo pacote que você instala é código de outra pessoa rodando no seu servidor. Às vezes, uma versão tem uma [[vulnerabilidade]] conhecida, publicada num aviso de segurança com a versão que corrige. Uma [[dependencia-vulneravel|dependência vulnerável]] é isso: um pacote do seu projeto numa versão com falha conhecida.

As ferramentas comparam as versões do seu projeto com a lista de avisos:

```bash
uvx pip-audit
npm audit
```

No GitHub, o Dependabot faz isso sozinho e abre um PR com a versão corrigida. Deixe ligado em todo repositório da Comp.

Fixar as versões, com o `uv.lock` e o `package-lock.json`, garante que o servidor roda exatamente o que você testou. O outro lado: uma versão fixada não se atualiza sozinha, e é por isso que o scanner precisa rodar sempre, de preferência no CI.

E desconfie de pacote com nome parecido com um famoso, poucos downloads ou criado ontem: pacote falso é um jeito comum de ataque.

## Abuso

Uma rota pode estar certinha e ainda assim ser abusada pela quantidade:

- Um login sem [[rate-limit|rate limit]] deixa testar mil senhas por minuto. Um PIN de 4 dígitos cai em segundos.
- Uma rota que chama um LLM ou manda e-mail custa dinheiro a cada chamada. Sem limite, um script esvazia o seu limite de gasto numa noite.

Limite por usuário e por IP, com mais rigor nas rotas de login, de cadastro, de "esqueci a senha" e nas caras. Depois de algumas tentativas erradas, faça a pessoa esperar.

Cuidado também com a mensagem de erro. "E-mail não cadastrado" conta para um atacante quais e-mails existem no seu sistema. "Se o e-mail estiver cadastrado, mandamos o link" serve igual para quem usa e não entrega nada.

## Headers e configuração

Muita falha não está no código, mas na configuração:

- HTTPS sempre. Em produção, nada de HTTP.
- Modo debug desligado em produção, e erro sem a pilha (stack trace) para o usuário. A pilha mostra caminhos, versões e às vezes dados.
- [[cors|CORS]] só com as origens do seu front (M10), nunca `*` com credenciais.
- Senhas padrão trocadas, painéis de administração fora do ar público.

E os [[header-de-seguranca|headers de segurança]], que o servidor manda para o navegador se proteger:

| Header | O que faz |
|---|---|
| `Content-Security-Policy` | Diz de onde o navegador pode carregar script, estilo e imagem. Um script injetado de outro lugar não roda |
| `X-Content-Type-Options: nosniff` | O navegador respeita o `Content-Type` e não "adivinha" que um texto é script |
| `Strict-Transport-Security` | O navegador só fala com o seu site por HTTPS |
| `X-Frame-Options` ou `frame-ancestors` na CSP | Ninguém põe o seu site dentro de um iframe para enganar o clique |

Na Vercel e na maioria das hospedagens, esses headers se configuram num arquivo, sem mexer no código.

## Princípio do menor privilégio

O [[menor-privilegio|princípio do menor privilégio]] diz: cada pessoa, chave e serviço tem só a permissão de que precisa, e nada mais.

- O app conecta no banco com um usuário que não pode apagar tabela.
- A chave do Supabase que vai para o front é a pública, e as regras de RLS limitam o que ela faz. A chave secreta fica só no back.
- O token do GitHub que roda no CI só lê o repositório, se só precisa ler.
- O monitor de um projeto acessa o painel do provedor, não o cartão da Comp.

Se uma chave vaza, o estrago é do tamanho da permissão dela. Permissão pequena, estrago pequeno.

## Logs e LGPD

O [[log]] serve para investigar o que aconteceu: quem fez o quê, quando, e o que deu errado. Logue a rota, o id do usuário, o status e o tempo. Nunca logue senha, token, número de cartão ou documento.

A [[lgpd|LGPD]], a Lei Geral de Proteção de Dados, regula o uso de [[dado-pessoal|dados pessoais]]: qualquer informação que identifica uma pessoa, como nome, e-mail, CPF, telefone e endereço. Alguns são [[dado-sensivel|dados sensíveis]], com regras mais rígidas: saúde, religião, orientação sexual, biometria, opinião política, origem racial.

O que a LGPD muda no código:

- **Coletar o mínimo.** Cada campo do cadastro precisa de um motivo. "Pode ser útil um dia" não é motivo.
- **Saber por que cada dado existe**, e usar só para isso. O e-mail coletado para login não vira lista de marketing sem a pessoa concordar.
- **Permitir apagar.** A pessoa pode pedir para ver e para apagar os dados dela, então o sistema precisa conseguir fazer isso.
- **Proteger o acesso.** Autorização em toda rota, menor privilégio, logs sem dado pessoal à toa.

Um vazamento de dado pessoal precisa ser comunicado à ANPD e às pessoas afetadas. Para o cliente da Comp, é prejuízo e é processo. Dado que você não coletou não vaza.

## Modelagem de ameaças em 15 minutos

A [[modelagem-de-ameacas|modelagem de ameaças]] é pensar nas falhas antes de escrever a feature, quando consertar ainda é barato. Para cada feature nova, quatro perguntas:

1. **O que tem valor aqui?** Dinheiro, dado pessoal, a conta de alguém, a reputação do cliente.
2. **Quem pode querer abusar?** Um usuário curioso, um concorrente, um script automático, um funcionário.
3. **Por onde entra?** As rotas, os campos de texto, os webhooks, os arquivos enviados.
4. **O que impede?** A regra no back, o teste, o limite, o log.

Um exemplo com o pagamento do M16:

| Pergunta | Resposta |
|---|---|
| O que tem valor | O status "pago" do pedido, que libera a entrega |
| Quem pode abusar | Um cliente que quer o produto sem pagar |
| Por onde entra | A rota do webhook, que é pública |
| O que impede | A assinatura do webhook, conferida antes de tudo, e a idempotência |

Se a última coluna fica vazia em alguma linha, você achou o que fazer antes de abrir o PR. Quinze minutos com a equipe no começo da feature evitam a semana de correção depois.

## Exemplo comentado

:::exemplo
Uma auditoria completa da loja de exercício do D3, com seis falhas plantadas. Cada uma é achada, explorada e corrigida, com o que impede que ela volte.

**1. Autorização quebrada.** `GET /pedidos/2`, logado como outra pessoa, devolve o pedido. A correção é a regra do dono no `_buscar`, usada no GET, no PUT e no DELETE, e o teste de cada uma. É o D5.

**2. Injeção de SQL.** A busca monta a consulta com f-string:

```python
sql = (
    "SELECT id, nome FROM produtos WHERE ativo = 1"
    f" AND nome LIKE '%{busca}%'"
)
```

A busca `x' OR 1=1 --` traz até os produtos desativados. A correção:

```python
sql = text(
    "SELECT id, nome FROM produtos WHERE ativo = 1"
    " AND nome LIKE :busca"
)
db.execute(sql, {"busca": f"%{busca}%"})
```

**3. XSS.** O template do Jinja foi criado sem `autoescape`, então um comentário com `<img src=x onerror=alert(1)>` roda na página do produto. A correção é `Environment(..., autoescape=True)`, e uma CSP que não aceita script inline.

**4. Segredo no código.** A chave do `/admin` está escrita em `app/config.py`. Quem acha o repositório no GitHub entra no admin. A correção: ler de `os.environ`, **trocar a chave**, porque a antiga ficou no histórico, e rodar o gitleaks no CI. É o D4.

**5. Dependência vulnerável.** A biblioteca de markdown copiada para o projeto está numa versão com aviso de segurança: a sintaxe de incluir um trecho lê qualquer arquivo do servidor. A correção é atualizar e não passar texto do usuário por ela. O `pip-audit` acha também o Jinja numa versão antiga, e o D4 pede para atualizar.

**6. Login sem rate limit.** O PIN tem 4 dígitos e o login deixa tentar à vontade: um script com um `for` acha o PIN em menos de um minuto. A correção é limitar as tentativas por usuário e por IP, e aceitar senha de verdade.
:::

## Cuidado de segurança

:::seguranca
Este módulo é o eixo de segurança inteiro da trilha. Leve para todo projeto da Comp:

- Toda rota com dono confere o dono, e tem teste.
- Dado do usuário nunca vira código: SQL parametrizado, HTML escapado, LLM sem poder de decisão.
- Nenhum segredo no Git nem no front. Vazou, troque a chave.
- Scanner de segredos e de dependências no CI.
- Rate limit no login e nas rotas caras.
- Colete o mínimo de dado pessoal, e nunca coloque dado pessoal em log.

E de novo: só ataque o que é seu ou o ambiente de exercício da Comp.
:::
