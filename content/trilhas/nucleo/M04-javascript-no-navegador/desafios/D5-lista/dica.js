// Um exemplo parecido: um contador que aumenta a cada clique.
const botao = document.querySelector('#mais')
const total = document.querySelector('#total')
let cliques = 0

botao.addEventListener('click', () => {
  cliques += 1                      // 1. muda o dado
  total.textContent = String(cliques)  // 2. atualiza a tela
})

// Para criar um elemento novo: document.createElement('p'),
// e para colocá-lo dentro de outro: pai.append(novo).
