// Roda depois do seu código. renderizar(), clicar(), texto(), esperar() e teste() vêm do site.
import { useContador } from './desafio'

function Painel({ inicial }: { inicial: number }) {
  const { valor, incrementar, zerar } = useContador(inicial)
  return (
    <div>
      <output>{valor}</output>
      <button className="mais" onClick={incrementar}>+1</button>
      <button className="zerar" onClick={zerar}>Zerar</button>
    </div>
  )
}

const valorDe = (tela: HTMLElement) => texto(tela.querySelector('output'))

teste('O hook useContador é exportado', () => {
  esperar(typeof useContador === 'function', 'Não achei o useContador. Ele precisa ser exportado com export function.')
})

teste('Começa no valor inicial', () => {
  const tela = renderizar(<Painel inicial={5} />)
  esperar(valorDe(tela) === '5', `Com inicial 5, o valor mostrado é "${valorDe(tela)}".`)
})

teste('incrementar soma 1 a cada clique', async () => {
  const tela = renderizar(<Painel inicial={0} />)
  await clicar(tela.querySelector('.mais'))
  await clicar(tela.querySelector('.mais'))
  esperar(valorDe(tela) === '2', `Depois de dois cliques em +1, o valor é "${valorDe(tela)}", e não "2". O valor precisa ficar num useState.`)
})

teste('zerar volta para 0', async () => {
  const tela = renderizar(<Painel inicial={3} />)
  await clicar(tela.querySelector('.mais'))
  await clicar(tela.querySelector('.zerar'))
  esperar(valorDe(tela) === '0', `Depois de zerar, o valor é "${valorDe(tela)}".`)
})

teste('Cada componente tem o seu próprio contador', async () => {
  const a = renderizar(<Painel inicial={0} />)
  const b = renderizar(<Painel inicial={0} />)
  await clicar(a.querySelector('.mais'))
  esperar(valorDe(a) === '1' && valorDe(b) === '0', `Cliquei só no primeiro, e os valores ficaram "${valorDe(a)}" e "${valorDe(b)}".`)
})
