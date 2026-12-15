---
id: nucleo.M02
titulo: Git e GitHub
trilha: nucleo
ordem: 2
semana: "1º bim · S4"
duracao_min: 180
termos: [repositorio, commit, hash, staging, branch, main, merge, conflito, push, pull, clone, fork, remoto, pull-request, review, diff, revert, reset, force-push, gitignore]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o que o Git guarda e a diferença entre Git e GitHub.
2. Dizer o que cada comando do dia a dia faz e quando usar cada um.
3. Trabalhar numa branch, abrir um Pull Request e revisar o de um colega.
4. Resolver um conflito de merge simples.
5. Desfazer um erro do jeito certo, sabendo a diferença entre `git revert` e `git reset`.
6. Evitar os problemas de segurança mais comuns com Git.

A partir daqui, toda entrega da trilha é feita por Pull Request. Vale ler com calma.

## Por que versionar

Sem controle de versão, um projeto acaba assim: `site_final.zip`, `site_final_v2.zip`, `site_final_v3_agora_vai.zip`. Ninguém sabe qual é o certo, o que mudou de um para o outro, nem como voltar para a versão que funcionava ontem.

O Git resolve isso guardando o histórico do projeto: cada mudança fica registrada com quem fez, quando e por quê. Se algo quebrar, dá para ver exatamente o que mudou e voltar atrás.

Num projeto da Comp, com cinco pessoas mexendo no mesmo código, é também a única forma de cada um trabalhar na sua parte sem apagar o trabalho do outro.

## Git e GitHub

São duas coisas diferentes, que quase sempre aparecem juntas:

- O **Git** é um programa que roda na sua máquina. Ele guarda o histórico do [[repositorio|repositório]], que é a pasta do projeto com tudo o que já aconteceu nela.
- O **GitHub** é um site que hospeda uma cópia do repositório na internet. Essa cópia é o [[remoto|remoto]], e é por ela que o time troca o código. O GitHub também acrescenta o que o Git não tem: [[pull-request|Pull Request]], [[review]] e CI (testes que rodam sozinhos a cada mudança).

Você consegue usar o Git sem o GitHub, mas não o contrário. Os comandos `git ...` que você digita no terminal são sempre do Git.

## As três áreas

Todo arquivo do projeto está em uma de três áreas, e cada comando move a mudança de uma área para a outra:

```
pasta de trabalho    o que você edita e salva
      |
      |  git add
      v
staging              o que vai no próximo commit
      |
      |  git commit
      v
histórico            os commits já gravados
```

1. **Pasta de trabalho:** os arquivos como estão no seu computador. Quando você salva uma edição no VS Code, a mudança está aqui.
2. **[[staging|Staging]]:** a lista do que vai entrar no próximo commit. Você escolhe o que vai para lá com `git add`.
3. **Histórico:** os [[commit|commits]] já gravados. Um commit é uma foto do staging naquele momento, com autor, data e mensagem.

O staging existe para você escolher. Se você mexeu em três arquivos mas só dois são da mesma mudança, você coloca só esses dois no staging e deixa o terceiro para outro commit.

## Os comandos, um por um

Esta é a seção mais importante do módulo. Não precisa decorar: volte aqui sempre que precisar.

| Comando | O que faz | Quando usar |
|---|---|---|
| `git clone <url>` | Baixa o repositório inteiro, com todo o histórico, e já liga ao remoto (`origin`) | Uma vez, para começar a trabalhar num projeto |
| `git status` | Mostra a branch atual e o que mudou, o que está no staging e o que ainda não é rastreado | O tempo todo, antes de cada `add` e `commit` |
| `git add <arquivo>` | Coloca a mudança no staging | Depois de conferir o que mudou |
| `git diff` | Mostra linha a linha o que mudou e ainda não foi para o staging (`--staged` mostra o que já foi) | Antes do `add`, para revisar o próprio código |
| `git commit -m "msg"` | Grava uma foto do staging no histórico local | Quando uma parte pequena está pronta e funcionando |
| `git log` | Mostra o histórico: hash, autor, data e mensagem de cada commit (`--oneline` resume) | Para achar quando algo mudou, ou o hash de um commit |
| `git push` | Envia os commits locais para o GitHub | Ao fim de cada parte, e antes de abrir o PR |
| `git pull` | Baixa os commits novos do GitHub e junta na sua branch | Antes de começar a trabalhar, todo dia |
| `git switch -c <nome>` | Cria uma branch nova e muda para ela (`git switch <nome>` só muda) | Para cada feature ou correção |
| `git merge <branch>` | Junta o histórico de outra branch na atual | Para trazer a main atualizada para a sua branch |
| `git stash` | Guarda as mudanças não commitadas numa gaveta (`git stash pop` traz de volta) | Quando precisa trocar de branch no meio de algo |

E o erro mais comum com cada um:

| Comando | Erro comum |
|---|---|
| `clone` | Clonar dentro de outro repositório |
| `status` | Não rodar, commitar sem olhar e levar um arquivo que não devia |
| `add` | `git add .` sem olhar, levando o `.env` ou arquivos gerados |
| `diff` | Pular, e só ver o erro no PR |
| `commit` | Commits enormes com a mensagem "ajustes" |
| `log` | Não saber ler o hash |
| `push` | Dar push na main |
| `pull` | Ficar dias sem `pull` e cair num conflito enorme |
| `switch -c` | Trabalhar direto na main |
| `merge` | Não testar depois do merge |
| `stash` | Esquecer o que está guardado |

Alguns detalhes que ajudam a ler essas tabelas:

- [[clone|Clonar]] é baixar o repositório. O [[remoto|remoto]] que vem junto se chama `origin` e aponta para o GitHub.
- Todo commit tem um [[hash]], um código como `a1b2c3d`. É o "nome" do commit, e é com ele que você diz ao Git de qual commit está falando.
- [[push|Push]] manda os seus commits para o GitHub. [[pull|Pull]] traz os commits dos outros para a sua máquina.
- O [[diff]] é a lista de linhas que entraram (com `+`) e saíram (com `-`). É o que você vai ler em todo review.

:::atencao
`git status` é de graça e evita a maioria dos acidentes. Rode antes de cada `git add` e de cada `git commit`.
:::

## Um bom commit

Um commit bom é pequeno e faz uma coisa só. Se a mensagem precisa de um "e" ("adiciona login e arruma o rodapé"), provavelmente são dois commits.

Na Comp, a mensagem segue o padrão **Conventional Commits**: um tipo, dois pontos e o que o commit faz, no presente.

| Tipo | Quando usar |
|---|---|
| `feat:` | Algo novo para quem usa |
| `fix:` | Corrige um bug |
| `docs:` | Só documentação |
| `refactor:` | Muda o código sem mudar o que ele faz |
| `test:` | Só testes |
| `chore:` | Manutenção (dependências, configuração) |

```
feat: adiciona botão de login com GitHub
fix: corrige a data no fuso de Brasília
docs: explica como rodar o back no README
refactor: separa a validação do formulário
```

Mensagens que não dizem nada: `ajustes`, `fix`, `mudanças`, `agora vai`. Daqui a um mês, nem você vai saber o que tem nesses commits.

## Branches

Uma [[branch]] é uma linha paralela do histórico. Você cria uma branch, faz os seus commits nela e a [[main]], que é a branch principal, continua intacta até o seu trabalho ser revisado.

```
main         o---o-----------o---o
                  \         /
feat/login         o---o---o
                        \
fix/rodape               o---o   (em andamento)
```

Na Comp, o nome da branch diz o tipo e o assunto: `feat/login`, `fix/data-do-evento`, `docs/readme`. Cada feature ou correção ganha a sua.

```bash
# vai para a main e traz o que os outros fizeram
git switch main
git pull
# cria a sua branch a partir daí
git switch -c feat/login
```

## Pull Request e review

O [[pull-request|Pull Request]] (PR) é o pedido para juntar a sua branch na main. É no PR que o time vê o diff, comenta e aprova. Esse é o fluxo de toda tarefa na Comp:

1. Criar a branch a partir da main atualizada.
2. Fazer commits pequenos.
3. Dar push da branch.
4. Abrir o PR no GitHub, com a descrição preenchida.
5. Receber o [[review]], ajustar com novos commits e responder os comentários.
6. Com a aprovação e o CI verde, fazer o [[merge]].

A descrição do PR responde três perguntas: **o quê** mudou, **por quê**, e **como testar**. Quem revisa não estava na sua cabeça quando você escreveu o código.

Revisar não é procurar culpado. Quem revisa lê o diff inteiro, roda o código quando dá, e pergunta em vez de acusar: "o que acontece se o CEP vier vazio?" funciona melhor que "isso está errado". Coisas para olhar em todo review:

- Alguma chave, senha ou token no código?
- O código faz o que a descrição diz?
- Algum erro passa em silêncio (um `try` que engole a exceção, uma checagem apagada)?
- Sobrou `print`, `console.log` ou código comentado?

## Conflitos

Um [[conflito]] acontece quando duas branches mudaram a mesma linha e o Git não tem como saber qual versão vale. Ele para o merge e marca o trecho no arquivo:

```
<<<<<<< HEAD
<h1>Trilha Comp 2027</h1>
=======
<h1>Bem-vinda, turma 2027</h1>
>>>>>>> main
```

- Entre `<<<<<<< HEAD` e `=======` está a versão da sua branch.
- Entre `=======` e `>>>>>>>` está a versão que está chegando (aqui, a da main).

Para resolver, você edita o arquivo até ficar do jeito certo: uma das versões, as duas, ou uma terceira. Apaga as três linhas de marcadores, e então:

```bash
git add index.html
# o Git já sugere a mensagem do merge
git commit
```

O VS Code mostra botões em cima do conflito ("Accept Current", "Accept Incoming", "Accept Both"). Eles ajudam, mas leia o resultado antes de commitar: o botão não sabe se o código ainda funciona.

:::atencao
Conflito não é erro seu, é só o Git pedindo ajuda. Quanto mais tempo sem `git pull`, maior o conflito. Traga a main para a sua branch com frequência.
:::

## Desfazer: revert x reset

Existem dois jeitos de desfazer um commit, e usar o errado causa estrago no time.

| | `git revert <hash>` | `git reset` |
|---|---|---|
| O que faz | Cria um commit novo que desfaz o commit escolhido | Move a branch para trás, como se os commits depois daquele ponto não existissem |
| Histórico | Preservado: o erro e a correção aparecem | Reescrito: os commits somem da branch |
| Seguro na main? | Sim. É o jeito certo de desfazer o que já foi para o GitHub | Não. Quem já tinha os commits fica com outro histórico, e o próximo push exige `--force` |
| Quando usar | Desfazer algo que já está no GitHub | Arrumar commits locais que ainda não foram enviados |

O `reset` tem três variações: `--soft` mantém as mudanças no staging, `--mixed` (o padrão) mantém na pasta de trabalho, e `--hard` apaga as mudanças de vez, sem volta fácil.

Em resumo: o [[revert]] desfaz acrescentando, e o [[reset]] desfaz apagando. Se o commit já saiu da sua máquina, é revert.

:::seguranca
Regra da Comp: na main, só `revert`. `reset --hard` e [[force-push]] na main são proibidos, e a proteção da main no GitHub bloqueia o force push.
:::

## Segurança com Git

- **Segredo commitado fica no histórico para sempre.** Apagar o arquivo no commit seguinte não resolve, porque qualquer clone ou [[fork]] continua com ele. Se vazou, a primeira coisa é trocar a chave no serviço.
- **O [[gitignore]] vem antes do primeiro commit**, com `.env`, `node_modules`, `.venv` e as pastas de build.
- **Projeto de cliente é sempre privado.** Repositório público é lido por robôs que procuram chaves, e eles acham em minutos.
- **Push na main sem review** pode colocar um bug ou uma chave em produção. Por isso a main é protegida e todo código entra por PR revisado.
- **Cuidado com `git add .`**: confira o `git status` antes.
- **Não cole token do GitHub em lugar nenhum**: nem no código, nem num print, nem numa conversa com IA.

## Exemplo comentado: uma feature do começo ao fim

A tarefa é colocar um título na página inicial. Tudo começa pela main atualizada:

```bash
git switch main
# traz o que o time fez desde ontem
git pull
# a branch desta tarefa
git switch -c feat/titulo
```

Você edita o `index.html` no VS Code e confere o que mudou antes de qualquer coisa:

```bash
# deve listar só o index.html
git status
# mostra a linha nova, com +
git diff
git add index.html
git commit -m "feat: adiciona título na página"
# -u liga a branch local à do GitHub
git push -u origin feat/titulo
```

No GitHub aparece o botão "Compare & pull request". Você abre o PR com a descrição:

```
O quê: título "Trilha Comp 2027" no topo da página.
Por quê: a página não dizia onde a pessoa estava.
Como testar: abrir index.html e conferir o título.
```

A revisora comenta: "o título deveria ser um `<h1>`, não um `<p>`". Você corrige na mesma branch, e o PR atualiza sozinho:

```bash
git add index.html
git commit -m "fix: usa h1 no título"
# depois do -u, basta push
git push
```

Com a aprovação e o CI verde, ela faz o merge. A feature está na main.

Agora o caso ruim: alguém deu push direto na main e o site quebrou. A correção é desfazer com revert, também por PR:

```bash
git switch main
git pull
# acha o culpado: 9f8e7d6 feat: novo menu
git log --oneline
git switch -c fix/desfaz-menu
# cria um commit novo que desfaz o 9f8e7d6
git revert 9f8e7d6
git push -u origin fix/desfaz-menu
```

O histórico mostra o erro e a correção, ninguém perde trabalho, e quem quiser consertar o menu parte do commit original.
