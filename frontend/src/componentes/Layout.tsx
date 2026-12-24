import { useQuery } from '@tanstack/react-query'
import { BookOpen, ChartColumn, Gauge, House, IdCard, LogOut, Route } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { useSessao } from '../auth/contexto'
import { api } from '../lib/api'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import { proximoModulo } from '../lib/progresso'
import { NOME_PAPEL, podeVerPainel } from '../lib/tl'
import { Marca } from './Marca'
import { Rodape } from './Rodape'

const NAV = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/trilhas', rotulo: 'Trilhas', Icone: Route },
  { para: '/progresso', rotulo: 'Progresso', Icone: ChartColumn },
  { para: '/dicionario', rotulo: 'Dicionário', Icone: BookOpen },
  { para: '/perfil', rotulo: 'Perfil', Icone: IdCard },
]

/** Na lateral: o módulo em andamento, com um traço por desafio obrigatório. */
function VoceEstaAqui() {
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })
  const m = trilhas.data && proximoModulo(trilhas.data)
  if (!m) return null
  const cor = AREAS[areaDoModulo(m.id)].cor
  return (
    <Link
      to={`/modulos/${m.id}`}
      className="mt-4 mb-2.5 hidden gap-2 rounded-[14px] border border-white/15 bg-fundo-fundo p-3 transition-colors hover:border-white/30 md:grid"
    >
      <span className="sobrelinha text-[11.5px] tracking-[0.08em]">Você está aqui</span>
      <span className="flex items-center gap-2.5">
        <span className="rounded-md px-1.5 py-0.5 font-mono text-[13px] font-bold text-fundo" style={{ background: cor }}>
          {codigoDoModulo(m.id)}
        </span>
        <span className="min-w-0 truncate text-sm font-semibold">{m.titulo}</span>
      </span>
      <span
        className="flex gap-1"
        role="img"
        aria-label={`${m.obrigatorios_concluidos} de ${m.obrigatorios} desafios obrigatórios`}
      >
        {Array.from({ length: m.obrigatorios }, (_, i) => (
          <i
            key={i}
            className="h-1.5 flex-1 rounded-full"
            style={{ background: i < m.obrigatorios_concluidos ? cor : '#ffffff1f' }}
          />
        ))}
      </span>
    </Link>
  )
}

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
      <aside className="sem-barra sticky top-0 z-10 flex flex-col gap-0.5 border-b border-linha bg-lateral px-3 py-3 md:h-dvh md:overflow-y-auto md:border-r md:border-b-0 md:py-5 [&>*]:flex-none">
        <div className="px-2 pb-3 md:pb-[18px]">
          <Marca />
        </div>
        <nav aria-label="Principal" className="sem-barra flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
          {[...NAV, ...(podeVerPainel(papel) ? [painel] : [])].map(({ para, rotulo, Icone }) => (
            <NavLink key={para} to={para} end={para === '/'} className={classeLink}>
              <Icone aria-hidden className="size-[18px] flex-none" />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto" />
        <VoceEstaAqui />
        <div className="hidden items-center gap-2.5 rounded-xl border border-linha p-2.5 md:flex">
          <span
            aria-hidden
            className="grid size-9 flex-none place-items-center rounded-full bg-dados text-sm font-bold text-fundo"
          >
            {nome.slice(0, 1).toUpperCase()}
          </span>
          <Link to="/perfil" className="min-w-0 flex-1 text-sm hover:text-white">
            <span className="block truncate font-semibold">{nome}</span>
            <small className="block text-[12.5px] text-apagado">{eu.data && NOME_PAPEL[eu.data.papel]}</small>
          </Link>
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
