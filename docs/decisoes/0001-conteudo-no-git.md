# 0001 · O conteúdo fica no Git, o estado fica no banco

**Data:** 28/11/2026 · **Situação:** aceita

## Contexto
Os módulos, desafios, dicas e o dicionário são escritos por vários gerentes e mudam ao longo do treinamento. O Tech Lead precisa liberar módulos sem esperar um deploy.

## Decisão
- Texto, desafios, gabaritos e dicionário ficam em `content/`, em Markdown e YAML. Mudar o conteúdo exige PR.
- O CI valida o formato com Pydantic (`uv run validar-conteudo`): campos, ids, `[[termos]]` do dicionário, `depende_de` sem ciclo, dica obrigatória e arquivos citados.
- Liberação, tentativas e progresso ficam no banco. Liberar um módulo é um botão no painel do TL, sem deploy.
- No deploy, um passo de sincronização copia o conteúdo validado para as tabelas.

## Consequências
- Um arquivo errado faz o CI falhar no PR, e nada quebra no ar.
- O id de um desafio nunca muda depois de publicado, para não perder o progresso de quem já fez.
- O gabarito fica no servidor. O front nunca recebe as respostas das questões objetivas.
