---
id: nucleo.M01
titulo: Ambiente e terminal
trilha: nucleo
ordem: 1
semana: "1º bim · S4"
duracao_min: 60
termos: [terminal, caminho-absoluto, caminho-relativo, path, variavel-de-ambiente, env]
---

> Texto de exemplo para o esqueleto do site. O texto final do módulo ainda vai ser escrito a partir da ficha.

## Por que o terminal
Todo projeto roda por comandos: instalar, rodar o servidor, usar o Git, acessar a VM. O [[terminal]] é onde você digita esses comandos. No Windows usamos o Git Bash, porque ele tem os mesmos comandos do macOS e do Linux do servidor.

## Navegar e mexer em arquivos
Um [[caminho-absoluto]] começa na raiz (`/home/ana/projeto`). Um [[caminho-relativo]] parte da pasta atual (`src/components`).

| Comando | O que faz | Exemplo |
|---|---|---|
| `pwd` | Mostra a pasta atual | `pwd` |
| `ls` | Lista o que tem na pasta | `ls -la` |
| `cd` | Entra numa pasta | `cd projeto/src` |
| `mkdir` | Cria uma pasta | `mkdir trilha` |
| `rm` | Apaga um arquivo | `rm notas.txt` |

:::atencao
O `rm` não manda para a lixeira. O que ele apaga, some.
:::

## PATH
Ao digitar `node`, o sistema procura o programa nas pastas do [[path]]. "Comando não encontrado" quase sempre é programa não instalado ou fora do PATH.

## Variáveis de ambiente
Uma [[variavel-de-ambiente]] guarda um valor fora do código. Segredos ficam num arquivo [[env]], que não vai para o GitHub.

:::seguranca
Comandos copiados da internet ou de uma IA rodam com as suas permissões. Antes de colar, leia o que o comando faz, principalmente se tiver `rm -rf`, `sudo` ou `curl ... | sh`.
:::
