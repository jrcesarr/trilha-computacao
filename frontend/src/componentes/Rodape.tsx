import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { AviaoItaJr } from './AviaoItaJr'

/* Quem toca a trilha: o Tech Lead primeiro, depois o diretor e os gerentes. */
const EQUIPE = [
  { apelido: 'Lhalho', cargo: 'Tech Lead' },
  { apelido: 'Peter Pan', cargo: 'Diretor' },
  { apelido: 'Ecstasy', cargo: 'Gerente' },
  { apelido: 'Sheldon', cargo: 'Gerente' },
  { apelido: 'Artificial', cargo: 'Gerente' },
]

/** Rodapé com a dedicatória da ITA Jr e a equipe da trilha, adaptado do rodapé do Mercado CASD. */
export function Rodape() {
  // Só vale no celular: a partir do sm a lista fica sempre aberta.
  const [listaAberta, setListaAberta] = useState(false)

  return (
    <footer className="border-t border-linha bg-lateral font-display text-tinta">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-[max(4vw,16px)] py-8 lg:flex-row lg:items-center lg:justify-center lg:gap-16">
        <div className="flex shrink-0 items-center gap-4 self-start lg:self-center">
          <span className="grid size-16 place-items-center rounded-xl bg-white/5 p-2">
            <AviaoItaJr className="size-full" />
          </span>
          <p>
            <span className="block text-xs font-medium tracking-wider text-apagado uppercase">Desenvolvido pela</span>
            <span className="block text-2xl font-bold text-front">ITA Jr</span>
          </p>
        </div>

        {/* No celular a lista é retrátil, para não ocupar a tela toda. */}
        <div>
          <button
            type="button"
            onClick={() => setListaAberta((a) => !a)}
            aria-expanded={listaAberta}
            aria-controls="rodape-equipe"
            className="flex w-full cursor-pointer items-center justify-between py-1 text-left sm:pointer-events-none sm:cursor-auto"
          >
            <span className="text-xs font-bold tracking-wider text-apagado uppercase">Equipe da trilha</span>
            <ChevronDown
              aria-hidden
              className={`size-5 text-apagado transition-transform duration-300 sm:hidden ${listaAberta ? 'rotate-180' : ''}`}
            />
          </button>
          <ul
            id="rodape-equipe"
            className={`${listaAberta ? 'grid' : 'hidden'} mt-4 grid-cols-1 gap-x-8 gap-y-4 sm:grid sm:grid-cols-3 xl:grid-cols-5`}
          >
            {EQUIPE.map(({ apelido, cargo }) => (
              <li key={apelido} className="text-sm font-bold">
                {apelido}
                <span className="text-xs font-medium text-apagado"> · {cargo}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
