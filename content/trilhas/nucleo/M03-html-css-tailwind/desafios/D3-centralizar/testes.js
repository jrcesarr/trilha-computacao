// Roda dentro da pré-visualização. teste(), esperar() e perto() vêm do site.
const palco = () => document.querySelector('.palco')
const cartao = () => document.querySelector('.cartao')

function centros() {
  const p = palco().getBoundingClientRect()
  const c = cartao().getBoundingClientRect()
  return {
    dx: c.left + c.width / 2 - (p.left + p.width / 2),
    dy: c.top + c.height / 2 - (p.top + p.height / 2),
  }
}

teste('O .palco e o .cartao continuam na página', () => {
  esperar(palco() && cartao(), 'Não achei o .palco ou o .cartao. Não mude as classes do HTML.')
  esperar(palco().contains(cartao()), 'O .cartao precisa continuar dentro do .palco.')
})

teste('O cartão está no meio na horizontal', () => {
  const { dx } = centros()
  esperar(Math.abs(dx) <= 2, `O centro do cartão está ${Math.round(dx)}px fora do meio, na horizontal.`)
})

teste('O cartão está no meio na vertical', () => {
  const { dy } = centros()
  esperar(Math.abs(dy) <= 2, `O centro do cartão está ${Math.round(dy)}px fora do meio, na vertical.`)
})

teste('O cartão continua com 180px de largura', () => {
  const largura = parseFloat(getComputedStyle(cartao()).width)
  esperar(perto(largura, 180, 1), 'Não mude o tamanho do cartão: centralize sem esticar.')
})

teste('Continua no meio se o palco mudar de tamanho', () => {
  const p = palco()
  const original = p.style.height
  p.style.height = '420px'
  const { dx, dy } = centros()
  p.style.height = original
  esperar(
    Math.abs(dx) <= 2 && Math.abs(dy) <= 2,
    'Com outro tamanho de palco, o cartão saiu do meio. Ele está posicionado com valores fixos em px?',
  )
})
