# Testes que pegam bugs (M11)

Os desafios D3, D4 e D5 do M11. Aqui o código já está pronto e certo: o que falta são os testes.

Como o site sabe que os seus testes são bons? O CI roda os seus testes duas vezes:

1. No código certo, onde eles precisam **passar**.
2. Em versões do código com um bug plantado, na pasta `mutantes/`, onde eles precisam **falhar**.

Um teste que passa até com o código errado não está testando nada. Isso se chama teste de mutação.

## Os desafios

Faça cada um numa branch e num PR para a `main` do **seu** repositório. Cada desafio tem o seu job no CI, e o site confere só o do desafio.

| Desafio | O que testar | Escreva em | Para conferir |
|---|---|---|---|
| D3 | `calcular_desconto`, em `app/desconto.py` | `tests/test_desconto.py` | `uv run python scripts/mutacao.py app/desconto.py tests/test_desconto.py mutantes/d3` |
| D4 | `DELETE /itens/{id}`, em `app/routers/itens.py` | `tests/test_apagar_item.py` | `uv run python scripts/mutacao.py app/routers/itens.py tests/test_apagar_item.py mutantes/d4` |
| D5 | O botão de favoritar do `CartaoItem` | `front/src/CartaoItem.test.tsx` | `cd front && npm install && npm run mutacao` |

Para só rodar os testes, sem os mutantes: `uv run pytest tests/test_desconto.py`, ou `npx vitest run` dentro de `front/`.

Não mude o código de `app/`, `front/src/CartaoItem.tsx` nem os mutantes: o desafio é escrever os testes.

## Os bugs estão à vista?

Estão: os arquivos de `mutantes/` são públicos, e comparar com o original mostra o bug. Tente primeiro escrever os testes só lendo as regras. Quando um bug escapar, aí sim compare e pense: que teste eu deveria ter escrito, só pelas regras, para pegar isso?
