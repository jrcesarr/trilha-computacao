---
id: nucleo.M01
titulo: Ambiente e terminal
trilha: nucleo
ordem: 1
semana: "1º bim · S4"
duracao_min: 60
termos: [terminal, pasta, caminho-absoluto, caminho-relativo, comando, path, variavel-de-ambiente, env]
---

Ao final deste módulo, você vai conseguir:

1. Navegar entre pastas e mexer em arquivos pelo terminal.
2. Instalar e conferir as ferramentas que a Comp usa.
3. Explicar o que é o PATH e por que aparece "comando não encontrado".
4. Explicar por que segredos ficam em variáveis de ambiente, e não no código.

## Por que o terminal

Todo projeto roda por [[comando|comandos]]: instalar as dependências, subir o servidor, usar o Git, acessar a máquina onde o site fica no ar. O [[terminal]] é onde você digita esses comandos e lê a resposta.

Clicar em botões é mais fácil no começo, mas não escala: um comando pode ser copiado para a documentação, repetido igualzinho por outra pessoa e automatizado. E o servidor onde o projeto roda não tem tela, só terminal.

No Windows, usamos o **Git Bash**, que vem junto com o Git. Ele tem os mesmos comandos do macOS e do Linux, então o que você aprende aqui funciona em qualquer máquina do time e no servidor.

## Navegar e mexer em arquivos

O terminal está sempre "dentro" de uma [[pasta]], a pasta atual. Todo caminho que você digita parte de algum lugar:

- Um [[caminho-absoluto]] começa na raiz do sistema, com `/`: `/home/ana/projeto/src`.
- Um [[caminho-relativo]] parte da pasta atual: `src/components`.
- `.` é a pasta atual, `..` é a pasta de cima e `~` é a sua pasta pessoal.

Se você está em `/home/ana/projeto`, então `src`, `./src` e `/home/ana/projeto/src` são o mesmo lugar. Já `../outro` é a pasta `outro` ao lado de `projeto`.

| Comando | O que faz | Exemplo |
|---|---|---|
| `pwd` | Mostra a pasta atual | `pwd` |
| `ls` | Lista o que tem na pasta (`-la` mostra os ocultos e os detalhes) | `ls -la` |
| `cd` | Entra numa pasta (`cd ..` sobe uma) | `cd projeto/src` |
| `mkdir` | Cria uma pasta (`-p` cria as do meio também) | `mkdir -p trilha/m1` |
| `touch` | Cria um arquivo vazio | `touch notas.txt` |
| `cp` | Copia um arquivo | `cp notas.txt copia.txt` |
| `mv` | Move ou renomeia | `mv copia.txt antigo.txt` |
| `rm` | Apaga um arquivo (`-r` apaga uma pasta e tudo dentro) | `rm antigo.txt` |
| `cat` | Mostra o conteúdo de um arquivo | `cat notas.txt` |

:::atencao
O `rm` não manda para a lixeira. O que ele apaga, some. Antes de um `rm -r`, rode `pwd` e `ls` para ter certeza de onde você está.
:::

Dica de produtividade: aperte `Tab` para completar nomes de pastas e arquivos, e a seta para cima para repetir o último comando.

## PATH

Quando você digita `node`, o terminal não procura o programa no computador inteiro. Ele olha só nas pastas listadas no [[path]], na ordem, e roda o primeiro que achar.

Por isso, "command not found" (comando não encontrado) quase sempre é uma destas duas coisas:

1. O programa não foi instalado.
2. Ele foi instalado, mas numa pasta que não está no PATH. Muitas vezes, fechar e abrir o terminal de novo resolve, porque o instalador mudou o PATH e o terminal aberto ainda tem a lista antiga.

Para ver o PATH, rode `echo $PATH`. Para saber de onde um programa está vindo, rode `which node`.

## Instalando a stack

Instale nesta ordem e confira cada um antes de seguir. Se a conferência mostrar uma versão, está certo.

| Ferramenta | Para quê | Conferir com |
|---|---|---|
| Git (traz o Git Bash no Windows) | Versionar o código e usar o terminal | `git --version` |
| Node.js LTS | Rodar o front (React) | `node -v` e `npm -v` |
| Python 3.12 ou mais novo | Rodar o back (FastAPI) | `python --version` |
| `uv` | Instalar as dependências do Python e rodar os comandos do back | `uv --version` |
| VS Code | Editar o código | `code --version` |

Se algum comando der "command not found" logo depois de instalar, feche e abra o terminal. Se continuar, volte à seção do PATH.

## Variáveis de ambiente

Uma [[variavel-de-ambiente]] é um valor que fica fora do código e que o programa lê quando roda. É onde ficam senhas, chaves de API e endereços que mudam entre a sua máquina e o servidor.

```bash
export NOME=Ana      # cria a variável nesta janela do terminal
echo $NOME           # mostra o valor: Ana
```

Nos projetos, as variáveis ficam num arquivo [[env]] na raiz, uma por linha:

```
DATABASE_URL=postgresql://localhost:5432/app
API_KEY=sk-...
```

O `.env` está no `.gitignore`, então nunca vai para o GitHub. O que vai é um `.env.example`, com os nomes das variáveis e sem os valores, para quem clonar saber o que preencher.

A regra é simples: o código vai para o GitHub, o segredo não.

:::seguranca
Comandos copiados da internet ou de uma IA rodam com as suas permissões. Antes de colar, leia o que o comando faz, principalmente se tiver `rm -rf`, `sudo` ou `curl ... | sh`.
:::
