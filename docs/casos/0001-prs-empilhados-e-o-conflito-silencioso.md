# Caso 0001 · PRs empilhados e o conflito que o Git não vê

**Data:** 15/12/2026 · **Onde:** PR #6 (M02: Git e GitHub) · **Para quem:** quem já fez o M02 e vai trabalhar com vários PRs abertos ao mesmo tempo

Este é um caso real do próprio repositório da trilha. Nada aqui foi inventado: os números e as mensagens de erro saíram de testes rodados de verdade. Ele mostra quatro armadilhas que aparecem juntas quando há muitos PRs abertos ao mesmo tempo e um deles depende do outro.

## Resumo em três frases

1. O PR do M02 apontava para a branch do M01. Depois que o M01 entrou na `main`, o PR continuou apontando para uma branch que ninguém usava mais.
2. Quando o destino virou a `main`, apareceram conflitos, porque a `main` tinha recebido o painel do TL (PR #4), que mexia nos mesmos arquivos.
3. Duas resoluções "óbvias" para esses conflitos davam errado: uma apagava 3 testes sem aviso, e a outra deixava o Git sem conflito, mas quebrava um teste. Esta é a pior das armadilhas, porque o Git não tem como perceber.

## O cenário: PRs empilhados

Os módulos foram escritos em sequência. O M02 começou a partir do M01, o M03 a partir do M02, e assim por diante. Cada um virou um PR que aponta para a branch do módulo anterior, e não para a `main`:

```
main ── PR #5 ──> conteudo/m01
                    └── PR #6 ──> conteudo/m02
                                     └── PR #7 ──> conteudo/m03
                                                      └── ... até o M18 (PR #22)
```

Isso se chama **PRs empilhados** (*stacked PRs*). A vantagem é que cada PR mostra só a sua parte. O diff do #6 mostra o M02, sem repetir o M01, o que deixa a revisão menor e mais fácil.

O custo é que a pilha precisa ser mantida. Cada vez que algo entra na `main`, a pilha fica um pouco mais desatualizada.

Enquanto a pilha esperava revisão, duas coisas entraram na `main`:

| Quando | O que entrou | Mexeu em |
|---|---|---|
| 14/12 à noite | PR #4: painel do TL | `api.ts`, `tipos.ts`, `test_rotas.py` e outros |
| 15/12 | PR #5: M01 | conteúdo do M01 e alguns ajustes |

A pilha inteira (M02 a M18) foi escrita **antes** do painel do TL existir.

---

## Armadilha 1: a base que ficou para trás

Depois que o PR #5 foi mergeado, o PR #6 continuava assim:

```
PR #6   base: conteudo/m01   ← já mergeada, ninguém mais usa
        CI: verde ✅   Mergeável: sim ✅
```

Tudo parecia certo, mas não estava, por dois motivos:

- **Se alguém clicasse em "Merge", o M02 entraria em `conteudo/m01`, e não na `main`.** O PR apareceria como mergeado, e o M02 não chegaria ao site.
- **O "verde" foi calculado contra a base errada.** O CI e o "sem conflitos" comparavam o M02 com o M01. Ninguém tinha comparado o M02 com a `main` atual, que já tinha o painel do TL.

> **Por que o GitHub não arrumou sozinho?** Ele só troca a base de um PR automaticamente quando a branch de base é **apagada**. A `conteudo/m01` continuou existindo depois do merge, então o PR #6 ficou apontando para ela.

**Como perceber:**

```bash
gh pr view 6 --json baseRefName      # para onde o PR aponta?
```

**Como corrigir:** apontar o PR para a `main`:

```bash
gh pr edit 6 --base main
```

Assim que o destino mudou, o GitHub recalculou e o PR passou a mostrar **conflito**. O verde de antes estava escondendo um problema.

> 💡 **Lição:** "CI verde" e "sem conflitos" só valem para a base para onde o PR aponta. Antes de mergear um PR empilhado, confira a base.

---

## Armadilha 2: a `main` andou enquanto a pilha esperava

O M02 e o painel do TL mexeram nas mesmas linhas, cada um do seu jeito. Dá para ver os conflitos **sem mexer em nada**, com um comando que simula o merge:

```bash
git fetch origin
git merge-tree --write-tree --name-only origin/main origin/conteudo/m02
```

Ele lista dois arquivos com conflito, que estão nas próximas seções:

- `frontend/src/lib/api.ts`
- `backend/tests/test_rotas.py`

### O conflito fácil: `api.ts`

Cada lado acrescentou tipos na mesma linha de `import`:

```ts
<<<<<<< conteudo/m02
import type { Dica, Modulo, Perfil, Termo, Trilha, TentativaResultado } from './tipos'
=======
import type { Modulo, ModuloTL, Perfil, Termo, TentativaResultado, Trilha, Turma } from './tipos'
>>>>>>> main
```

O M02 precisa de `Dica`, e o painel precisa de `ModuloTL` e `Turma`. A resposta certa é juntar os dois lados:

```ts
import type { Dica, Modulo, ModuloTL, Perfil, Termo, TentativaResultado, Trilha, Turma } from './tipos'
```

Esse é o conflito "de livro": os dois lados estão certos e se completam. O difícil vem a seguir.

---

## Armadilha 3: escolher um lado e apagar o trabalho do outro

No fim do `test_rotas.py`, cada lado tinha acrescentado testes novos no mesmo lugar:

```python
<<<<<<< conteudo/m02
def test_dica_registra_uso_e_vai_para_o_progresso(api, sessao): ...
def test_dica_de_desafio_sem_dica_ou_modulo_fechado(api, sessao): ...
def test_desafio_de_repositorio_pela_rota(api, sessao): ...
=======
def test_estatisticas_contam_so_bixos(api): ...
def test_concluintes_do_modulo(api): ...
>>>>>>> main
```

Os editores oferecem botões como **"Accept Current"**, **"Accept Incoming"** e **"Accept Both"**. Com pressa, é tentador clicar em "Accept Incoming" (ficar com a `main`) em todo o arquivo.

O resultado é que **os 3 testes do M02 somem**, e nada avisa. O conflito some, os testes que sobraram rodam, e ninguém percebe que faltam testes. As dicas e os desafios de repositório ficam sem teste nenhum.

Aqui, os dois blocos são testes diferentes, sobre assuntos diferentes. A resposta certa é **manter os dois**.

> 💡 **Lição:** um bloco de conflito não significa que um lado está errado. Muitas vezes significa só que os dois escreveram no mesmo lugar. Antes de escolher um lado, leia o que cada um faz.

**Como perceber:** conte os testes antes e depois do merge.

```bash
git show origin/main:backend/tests/test_rotas.py          | grep -c '^def test_'   # 19
git show origin/conteudo/m02:backend/tests/test_rotas.py  | grep -c '^def test_'   # 16
grep -c '^def test_' backend/tests/test_rotas.py          # depois do merge: deve dar 22
```

O 22 sai assim: 13 testes já existiam nos dois lados, a `main` trouxe 6 novos (13 + 6 = 19) e o M02 trouxe 3 novos (13 + 3 = 16). Então 13 + 6 + 3 = 22. Se der menos que isso, algum teste foi apagado.

---

## Armadilha 4: o conflito que o Git não vê

Esta é a principal lição do caso.

O primeiro bloco de conflito do `test_rotas.py` era sobre as respostas certas do M01, usadas pelo teste que completa o módulo inteiro:

```python
<<<<<<< conteudo/m02
    g = {d.id.rsplit(".", 1)[1]: d for d in carregar(CONTENT).modulos[M01].desafios}
    respostas = { "D1": ..., "D2": ..., ..., "D7": ... }
=======
    respostas = respostas_certas_do_m01()
>>>>>>> main
```

A versão da `main` parece claramente melhor, porque guardou a lógica numa função reaproveitável. Ela também é usada pelo teste novo do painel (`test_concluintes_do_modulo`). Então a escolha natural é ficar com a `main`.

Só que a função, na `main`, é assim:

```python
def respostas_certas_do_m01() -> dict[str, dict]:
    g = {d.id.rsplit(".", 1)[1]: d for m in carregar(CONTENT).modulos.values() for d in m.desafios}
    #                                  ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    #                                  passa por TODOS os módulos, não só pelo M01
    return {
        "D1": {"escolhidas": g["D1"].corretas},
        ...
    }
```

Ela monta um dicionário cuja chave é só o sufixo do desafio (`"D1"`, `"D2"`...), percorrendo **todos** os módulos. Quando dois módulos têm um `D1`, o que vem depois **sobrescreve** o anterior.

- **Na `main`, com só o M01:** só existe um `D1`, que é de múltipla escolha. Funciona.
- **Depois do merge, com o M01 e o M02:** o `D1` do M02 sobrescreve o do M01. O `D1` do M02 é de outro tipo (`associar`), que não tem o campo `corretas`.

O resultado ao rodar os testes:

```
tests/test_rotas.py:42: in respostas_certas_do_m01
E   AttributeError: 'Associar' object has no attribute 'corretas'

FAILED tests/test_rotas.py::test_concluir_o_modulo
FAILED tests/test_rotas.py::test_concluintes_do_modulo
```

O ponto central:

- A `main` sozinha passava em todos os testes.
- O M02 sozinho passava em todos os testes.
- **A junção dos dois quebra**, mesmo resolvendo o conflito de texto do jeito que parecia mais correto.

A função da `main` tinha uma suposição escondida: "só existe um módulo". Ela era verdadeira quando a função foi escrita. O M02 tornou essa suposição falsa, e ninguém errou sozinho. A versão do M02 já tinha evitado o problema, porque olhava só o M01 (`modulos[M01]`).

Isso se chama **conflito semântico**. O Git compara **texto**, linha por linha, e não sabe o que o código **faz**. Dois textos podem se juntar sem nenhum `<<<<<<<` e mesmo assim formar um programa errado.

**A correção:** ficar com a função da `main`, que é a melhor ideia, e trazer para ela a restrição que o M02 já tinha:

```python
def respostas_certas_do_m01() -> dict[str, dict]:
    g = {d.id.rsplit(".", 1)[1]: d for d in carregar(CONTENT).modulos[M01].desafios}
    ...
```

> 💡 **Lição:** "resolvi o conflito" não quer dizer "o código funciona". Depois de resolver, **rode os testes**. Aqui foram eles que encontraram o bug. Sem eles, o erro só apareceria quando alguém mexesse nessa parte de novo.

---

## O experimento: três resoluções, três resultados

Os três jeitos de resolver o `test_rotas.py` foram testados numa cópia separada do repositório, com a suíte inteira do backend:

| Resolução | Conflito some? | Resultado dos testes | O que aconteceu |
|---|---|---|---|
| **A)** Ficar com a `main` nos dois blocos | Sim | 106 passaram, **2 falharam** | Bug da armadilha 4 **e** 3 testes do M02 apagados (armadilha 3) |
| **B)** Função da `main` + manter todos os testes | Sim | 109 passaram, **2 falharam** | Nenhum teste perdido, mas o bug da armadilha 4 continua |
| **C)** B + restringir a função ao M01 | Sim | **111 passaram** ✅ | Correto |

Repare que o conflito some nos três casos, então o Git fica satisfeito com qualquer um deles. Só os testes, e a contagem de testes, mostram a diferença. Na resolução A, os 3 testes que sumiram nem aparecem como falha: eles simplesmente deixam de existir.

---

## Checklist para PRs empilhados

**Antes de mergear um PR da pilha:**

- [ ] Ver para onde ele aponta: `gh pr view <n> --json baseRefName`
- [ ] Se a base já foi mergeada, apontar para a `main`: `gh pr edit <n> --base main`
- [ ] Prever conflitos sem mexer em nada: `git merge-tree --write-tree --name-only origin/main origin/<branch>`

**Ao resolver um conflito:**

- [ ] Ler os dois lados antes de escolher. Pode ser "juntar os dois" (como nos `import`) ou "manter os dois" (como nos testes novos).
- [ ] Desconfiar de "Accept Current / Incoming" aplicado no arquivo inteiro.
- [ ] Procurar suposições que o outro lado quebrou: "só existe um módulo", "esta lista nunca fica vazia", "este campo sempre existe".
- [ ] Rodar **todos** os testes, não só os do arquivo com conflito.
- [ ] Comparar a quantidade de testes antes e depois.

**Para a pilha dar menos trabalho:**

- [ ] Apagar a branch depois do merge. Assim o GitHub aponta o próximo PR para a `main` sozinho. Dá para ligar isso em *Settings → General → Automatically delete head branches*.
- [ ] Mergear a pilha em ordem e sem demorar. Quanto mais tempo ela fica parada, mais a `main` anda e mais conflitos se acumulam.
- [ ] Resolver o conflito **uma vez**, no primeiro PR da pilha. Os PRs seguintes já partem dele e herdam a resolução. Só voltam a ter conflito se mexerem de novo nas mesmas linhas, como o M07, que mexe de novo no `api.ts`.

---

## Para praticar

<details>
<summary><b>1.</b> O PR #6 estava com CI verde e "sem conflitos". Por que não dava para mergear com segurança?</summary>

Porque os dois sinais foram calculados contra `conteudo/m01`, a base para onde ele apontava, e não contra a `main`. Além disso, mergear ali levaria o M02 para uma branch que ninguém usava mais, e ele não chegaria ao site.
</details>

<details>
<summary><b>2.</b> Na resolução A, por que a perda de 3 testes não apareceu como falha?</summary>

Um teste apagado não roda e, por isso, não falha. O relatório só mostra o que existe: "106 passaram" parece normal se você não sabe que deveriam ser 109. Por isso a contagem de testes antes e depois faz parte do checklist.
</details>

<details>
<summary><b>3.</b> A função <code>respostas_certas_do_m01()</code> estava errada na <code>main</code>?</summary>

Ela funcionava, mas era frágil. Estava certa para o mundo em que foi escrita, com um módulo só, e dependia de uma suposição que ninguém escreveu. O nome dizia "do M01", mas o código olhava todos os módulos. Quando o nome e o código dizem coisas diferentes, vale desconfiar.
</details>

<details>
<summary><b>4.</b> Invente outro exemplo de conflito semântico, em que o Git junta tudo sem reclamar e mesmo assim o programa quebra.</summary>

Um exemplo: a pessoa A renomeia a função `calcular_nota()` para `nota_final()` e troca todas as chamadas que existiam. Ao mesmo tempo, a pessoa B, em outra branch, escreve um arquivo novo que chama `calcular_nota()`. Como ninguém mexeu nas mesmas linhas, o Git junta tudo sem conflito. Mas o arquivo de B chama uma função que não existe mais. Quem pega isso são os testes, o verificador de tipos ou o lint.
</details>

## Palavras deste caso

- **Base (de um PR):** a branch onde o PR vai entrar quando for mergeado.
- **PRs empilhados:** PRs em que cada um aponta para a branch do anterior, e não para a `main`.
- **Conflito (textual):** quando os dois lados mudaram as mesmas linhas e o Git não sabe qual manter. Ele marca com `<<<<<<<`, `=======` e `>>>>>>>`.
- **Conflito semântico:** quando o Git junta tudo sem reclamar, mas o resultado está errado, porque um lado quebrou uma suposição do outro.
- **Retargetar:** mudar a base de um PR (`gh pr edit <n> --base main`).
