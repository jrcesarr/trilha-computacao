# Avisos de segurança das dependências

Uma cópia dos avisos publicados para as bibliotecas que este projeto usa, do jeito que aparecem num GitHub Security Advisory ou no Dependabot. Num projeto de verdade, quem avisa é o `pip-audit`, o `npm audit` e o Dependabot.

## MDZ-2026-01 · markdownzinho · leitura de arquivo do servidor

| Campo | Valor |
|---|---|
| Gravidade | Alta |
| Versões afetadas | anteriores à 1.2.0 |
| Corrigida em | 1.2.0 |

A sintaxe `[[incluir:caminho]]` lê qualquer arquivo que o processo do servidor consiga ler, e não só os trechos prontos da pasta do projeto. Quem consegue escrever um texto que passa pelo markdownzinho consegue ler arquivos de configuração do servidor, como os `.env`.

A versão 1.2.0 só aceita nomes da pasta `trechos/` e recusa `..` e caminhos absolutos. Se não der para atualizar, não passe pelo markdownzinho texto escrito pelo usuário.
