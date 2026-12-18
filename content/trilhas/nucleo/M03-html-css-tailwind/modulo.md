---
id: nucleo.M03
titulo: HTML, CSS e Tailwind
trilha: nucleo
ordem: 3
semana: "1º bim · S5"
duracao_min: 150
termos: [html, css, tag, elemento, atributo, semantica, acessibilidade, seletor, especificidade, box-model, flexbox, grid, responsivo, media-query, tailwind, classe-utilitaria, devtools]
---

Ao final deste módulo, você vai conseguir:

1. Montar uma página com HTML semântico: cabeçalho, navegação, seções, rodapé e formulário.
2. Explicar o box model e posicionar elementos com flexbox e grid.
3. Fazer uma página que funciona no celular e no desktop.
4. Ler e escrever classes do Tailwind sabendo o que cada uma faz.
5. Usar o DevTools para inspecionar e corrigir um layout.
6. Revisar um layout gerado por IA e apontar o que está errado.

## O que o navegador recebe

Toda página é feita de três camadas:

| Camada | Cuida de | Exemplo |
|---|---|---|
| [[html]] | A estrutura: o que é título, parágrafo, botão, formulário | `<button>Enviar</button>` |
| [[css]] | A aparência: cor, tamanho, posição | `button { color: white; }` |
| JavaScript | O comportamento: o que acontece no clique | `botao.onclick = ...` (módulo M04) |

O navegador lê o HTML de cima para baixo e monta uma árvore de [[elemento|elementos]]: o `<body>` tem um `<header>`, que tem um `<nav>`, que tem links. O CSS e o JavaScript trabalham em cima dessa árvore.

Cada elemento é escrito com uma [[tag]] de abertura e uma de fechamento, e pode ter [[atributo|atributos]], que são informações extras:

```html
<!-- tag "a", atributos href e class, e o texto -->
<a href="/contato" class="link">Fale com a gente</a>
```

## HTML semântico

[[semantica|Semântica]] é usar a tag que diz o que a coisa é, e não só como ela parece. Um `<div>` com cara de botão parece um botão, mas o navegador não sabe que é um.

| Tag | Significa |
|---|---|
| `<header>` | O cabeçalho da página ou de uma seção |
| `<nav>` | Um bloco de links de navegação |
| `<main>` | O conteúdo principal (um por página) |
| `<section>` | Uma parte da página com um assunto, normalmente com título |
| `<article>` | Algo que faz sentido sozinho: um post, um card de produto |
| `<footer>` | O rodapé |
| `<button>` | Uma ação na própria página (enviar, abrir, favoritar) |
| `<a>` | Um link para outro endereço |
| `<form>` | Um formulário, que envia os campos juntos |
| `<label>` | O nome de um campo, ligado a ele pelo `for` |
| `<input>` | Um campo para digitar ou escolher |

Por que isso importa:

- **[[acessibilidade|Acessibilidade]]:** quem usa leitor de tela ouve "botão, Enviar" num `<button>`. Num `<div>`, ouve só "Enviar", sem saber que dá para clicar.
- **Teclado:** `<button>` e `<a>` recebem foco com Tab e funcionam com Enter. Um `<div>` com `onclick` não.
- **Busca:** o Google entende melhor uma página com `<main>`, `<article>` e títulos em ordem.

A regra prática: se leva para outro endereço, é `<a>`. Se faz algo na página, é `<button>`.

```html
<form>
  <label for="email">Seu e-mail</label>
  <input id="email" type="email" name="email" />
  <button type="submit">Quero receber</button>
</form>
```

## CSS: seletores e cascata

O CSS escolhe os elementos por um [[seletor]] e aplica as declarações:

```css
/* toda tag p */
p { color: gray; }

/* todo elemento com class="destaque" */
.destaque { color: orange; }

/* o elemento com id="topo" */
#topo { color: white; }

/* links que estão dentro de um nav */
nav a { font-weight: 700; }
```

Quando duas regras brigam pelo mesmo elemento, ganha a mais específica. Essa é a [[especificidade]]: id ganha de classe, e classe ganha de tag. Se as duas têm o mesmo peso, ganha a que vem depois no arquivo. Essa é a cascata, o "C" do CSS.

"Meu estilo não pegou" quase sempre é uma destas coisas: o seletor não acha o elemento (erro de digitação na classe), outra regra mais específica está ganhando, ou o arquivo de CSS nem foi carregado. O [[devtools|DevTools]] mostra as três: clique com o botão direito no elemento, **Inspecionar**, e veja na aba Styles quais regras se aplicam e quais estão riscadas.

## Box model

Todo elemento é uma caixa com quatro camadas, de dentro para fora. Esse é o [[box-model|box model]]:

```
+-------------------- margin --------------------+
|  +------------------ border -----------------+ |
|  |  +-------------- padding --------------+  | |
|  |  |                                     |  | |
|  |  |              conteúdo               |  | |
|  |  |                                     |  | |
|  |  +-------------------------------------+  | |
|  +-------------------------------------------+ |
+------------------------------------------------+
```

- **Conteúdo:** o texto ou a imagem.
- **Padding:** o espaço de dentro, entre o conteúdo e a borda. Tem a cor do fundo.
- **Border:** a borda.
- **Margin:** o espaço de fora, que afasta a caixa das vizinhas.

Por padrão, `width: 200px` vale só para o conteúdo, e o padding e a borda somam por fora. Com `box-sizing: border-box`, os 200px já incluem tudo, o que é bem mais fácil de prever. O Tailwind já liga isso para todos os elementos.

:::exemplo
No DevTools, passe o mouse sobre um elemento: o navegador pinta o conteúdo de azul, o padding de verde e a margem de laranja. É o jeito mais rápido de descobrir de onde vem um espaço que você não pediu.
:::

## Flexbox e grid

São as duas ferramentas para posicionar elementos.

O [[flexbox]] organiza os filhos em **uma direção**, numa linha ou numa coluna. É o certo para um menu, uma barra com logo e botões, ou centralizar uma coisa dentro de outra.

O [[grid]] organiza em **duas direções**, linhas e colunas ao mesmo tempo. É o certo para uma galeria de cards ou o layout geral de uma página com barra lateral.

| Propriedade | Vai em | O que faz |
|---|---|---|
| `display: flex` | Pai | Liga o flexbox |
| `flex-direction` | Pai | `row` (linha, o padrão) ou `column` |
| `justify-content` | Pai | Alinha no eixo principal: `center`, `space-between` |
| `align-items` | Pai | Alinha no eixo cruzado: `center`, `stretch` |
| `gap` | Pai | Espaço entre os filhos |
| `display: grid` | Pai | Liga o grid |
| `grid-template-columns` | Pai | As colunas: `repeat(3, 1fr)` são três colunas iguais |
| `place-items: center` | Pai | Centraliza os filhos nos dois eixos |

Repare que tudo vai no **pai**. Você não posiciona o filho: você diz ao pai como arrumar os filhos.

```css
.menu {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.galeria {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
```

## Responsividade

Uma página [[responsivo|responsiva]] se ajusta ao tamanho da tela. Três ferramentas:

- **Unidades relativas:** `rem` é relativo ao tamanho da fonte (1rem costuma ser 16px), e `%` é relativo ao pai. Elas acompanham a tela e o zoom; `px` fixo não.
- **[[media-query|Media query]]:** uma regra que só vale a partir de uma largura.
- **Mobile first:** você escreve o CSS do celular primeiro, e acrescenta o que muda para telas maiores.

```css
/* celular: uma coluna */
.galeria {
  display: grid;
  grid-template-columns: 1fr;
}

/* a partir de 768px: três colunas */
@media (min-width: 768px) {
  .galeria { grid-template-columns: repeat(3, 1fr); }
}
```

Para testar, abra o DevTools e clique no ícone de celular (**Toggle device toolbar**). Dá para escolher o modelo do aparelho e ver a página como ele vê.

## Tailwind

O [[tailwind|Tailwind]] é um jeito de escrever CSS sem sair do HTML. Em vez de inventar uma classe `.cartao` e escrever o CSS dela em outro arquivo, você usa várias [[classe-utilitaria|classes utilitárias]], cada uma com uma declaração só:

| CSS | Tailwind |
|---|---|
| `padding: 1rem` | `p-4` |
| `margin-top: 0.5rem` | `mt-2` |
| `display: flex` | `flex` |
| `justify-content: center` | `justify-center` |
| `align-items: center` | `items-center` |
| `gap: 1rem` | `gap-4` |
| `font-weight: 700` | `font-bold` |
| `border-radius: 0.75rem` | `rounded-xl` |
| `background: white` | `bg-white` |
| Media query a partir de 768px | prefixo `md:`, como em `md:flex` |

Os números seguem uma escala: cada unidade é 0.25rem (4px). Então `p-4` é 1rem, `p-2` é 0.5rem e `p-8` é 2rem.

Por que a Comp usa:

- Você não troca de arquivo nem inventa nomes de classe.
- O time inteiro usa a mesma escala de espaçamentos e cores, e o site fica consistente.
- O CSS que não é usado não vai para o site.

A desvantagem é que o HTML fica cheio de classes. No React (M05), isso se resolve com componentes: você escreve as classes do cartão uma vez, dentro do componente `Cartao`, e reaproveita.

## Layout feito por IA

A IA escreve HTML com Tailwind muito rápido, e muitas vezes o resultado parece certo na primeira olhada. Os erros mais comuns ficam escondidos:

- Tudo em `<div>`: botões e links que não funcionam pelo teclado.
- Campos de formulário sem `<label>`.
- Feito só para uma largura: some no celular ou estoura no desktop.
- Classes que não existem, inventadas pela IA, e que não fazem nada.

Antes de aceitar: leia o HTML procurando as tags certas, navegue usando só o Tab, e teste no modo celular do DevTools.

## Exemplo comentado: um cartão de perfil, três vezes

**1. Só HTML.** A estrutura, com as tags certas:

```html
<article>
  <img src="ana.jpg" alt="Foto da Ana" />
  <h2>Ana Souza</h2>
  <p>Tech Lead</p>
  <a href="https://github.com/ana">GitHub</a>
</article>
```

O `alt` da imagem é o que o leitor de tela lê, e o que aparece se a imagem não carregar.

**2. Com CSS.** Uma classe para o cartão e as regras num arquivo à parte:

```css
.perfil {
  /* foto e textos lado a lado, */
  display: flex;
  /* alinhados pelo meio da altura, */
  align-items: center;
  /* com espaço entre eles */
  gap: 1rem;
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: white;
}

.perfil img {
  width: 4rem;
  height: 4rem;
  border-radius: 50%;
}
```

**3. Com Tailwind.** As mesmas regras, direto no HTML:

```html
<article
  class="flex items-center gap-4 rounded-xl bg-white p-6"
>
  <img
    class="size-16 rounded-full"
    src="ana.jpg"
    alt="Foto da Ana"
  />
  <div>
    <h2 class="font-bold">Ana Souza</h2>
    <p class="text-gray-600">Tech Lead</p>
  </div>
</article>
```

Agora o celular. Num cartão estreito, foto e texto lado a lado ficam apertados. Mobile first: no celular, um embaixo do outro; a partir de `md`, lado a lado.

```html
<article
  class="flex flex-col items-center gap-4 p-6 md:flex-row"
>
```

`flex-col` vale sempre, e `md:flex-row` troca para linha a partir de 768px.

## Cuidado de segurança

:::seguranca
Formulário no HTML não é segurança. `required`, `maxlength` e `type="email"` ajudam quem está preenchendo, mas qualquer pessoa apaga esses atributos pelo DevTools e envia o que quiser. A validação de verdade acontece no back (M09).
:::

Outro cuidado: um link para outro site com `target="_blank"` deve levar `rel="noopener noreferrer"`. Sem isso, a página aberta consegue mexer na aba que abriu o link.

```html
<a href="https://github.com/ana" target="_blank"
   rel="noopener noreferrer">GitHub</a>
```
