import { useQuery } from '@tanstack/react-query'
import { BookOpen, Gauge, House, LogOut, Route } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useSessao } from '../auth/contexto'
import { api } from '../lib/api'
import { podeVerPainel } from '../lib/tl'
import { Marca } from './Marca'
import { Rodape } from './Rodape'

const NAV = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/trilhas', rotulo: 'Trilhas', Icone: Route },
  { para: '/dicionario', rotulo: 'Dicionário', Icone: BookOpen },
]

const PAPEL = { bixo: 'Bixo', monitor: 'Monitor', gerente: 'Gerente', diretor: 'Diretor', tl: 'Tech Lead' } as const

function classeLink({ isActive }: { isActive: boolean }) {
  return [
    'relative flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-2.5 text-[15px] font-medium',
    isActive
      ? 'bg-cartao text-white before:absolute before:-left-3 before:inset-y-2.5 before:w-[3px] before:rounded before:bg-front'
      : 'text-suave hover:bg-white/5 hover:text-white',
  ].join(' ')
}

export function Layout() {
  const { sair } = useSessao()
  const eu = useQuery({ queryKey: ['eu'], queryFn: api.eu })
  const nome = eu.data?.nome || eu.data?.github || ''
  const papel = eu.data?.papel
  const painel = { para: '/tl', rotulo: papel === 'tl' ? 'Painel do TL' : 'Painel da turma', Icone: Gauge }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-10 flex flex-col gap-0.5 border-b border-linha bg-lateral px-3 py-3 md:h-dvh md:border-r md:border-b-0 md:py-5">
        <div className="px-2 pb-3 md:pb-[18px]">
          <Marca />
        </div>
        <nav aria-label="Principal" className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
          {[...NAV, ...(podeVerPainel(papel) ? [painel] : [])].map(({ para, rotulo, Icone }) => (
            <NavLink key={para} to={para} end={para === '/'} className={classeLink}>
              <Icone aria-hidden className="size-[18px] flex-none" />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden items-center gap-2.5 rounded-xl border border-linha p-2.5 md:flex">
          <span
            aria-hidden
            className="grid size-9 flex-none place-items-center rounded-full bg-dados text-sm font-bold text-fundo"
          >
            {nome.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-semibold">{nome}</span>
            <small className="block text-[12.5px] text-apagado">{eu.data && PAPEL[eu.data.papel]}</small>
          </span>
          <button type="button" onClick={sair} className="rounded-lg p-2 text-suave hover:bg-white/10" title="Sair">
            <LogOut aria-hidden className="size-4" />
            <span className="sr-only">Sair</span>
          </button>
        </div>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-col">
        <main className="w-full max-w-[1200px] flex-1 px-[max(4vw,16px)] pt-7 pb-14">
          <Outlet />
        </main>
        <Rodape />
      </div>
    </div>
  )
}
