import { useQuery } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { Link } from 'react-router'
import { useSessao } from '../auth/contexto'
import { Carregando, Falha } from '../componentes/pecas'
import { api } from '../lib/api'
import { AREAS, codigoDoModulo } from '../lib/areas'
import { proximoModulo, totais } from '../lib/progresso'
import { NOME_PAPEL } from '../lib/tl'

const DATA_LONGA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase() || '?'
}

/** O perfil como um passe de metrô: quem é, onde está na trilha e quanto já andou. */
export function Perfil() {
  const { sair } = useSessao()
  const eu = useQuery({ queryKey: ['eu'], queryFn: api.eu })
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })

  if (eu.isPending || trilhas.isPending) return <Carregando />
  if (eu.isError) return <Falha erro={eu.error} />
  if (trilhas.isError) return <Falha erro={trilhas.error} />

  const p = eu.data
  const nome = p.nome || p.github
  const t = totais(trilhas.data)
  const atual = proximoModulo(trilhas.data)

  return (
    <div className="grid items-start gap-[18px] lg:grid-cols-2">
      <section
        aria-labelledby="passe"
        className="relative overflow-hidden rounded-[22px] bg-bilhete p-[22px] text-fundo shadow-[0_24px_50px_-28px_#000]"
      >
        <div aria-hidden className="-mx-[22px] -mt-[22px] mb-[18px] flex h-2">
          {Object.values(AREAS).map((a) => (
            <span key={a.nome} className="flex-1" style={{ background: a.cor }} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2.5">
          <p className="sobrelinha text-[11.5px] text-[#5b5a7a]">Passe Trilha Comp</p>
          <p className="font-mono text-xs font-semibold text-[#5b5a7a]">@{p.github}</p>
        </div>
        <div className="mt-[18px] flex items-center gap-4">
          <span
            aria-hidden
            className="grid size-[76px] flex-none place-items-center rounded-[18px] bg-dados font-display text-[26px] font-bold"
          >
            {iniciais(nome)}
          </span>
          <div className="min-w-0">
            <h1 id="passe" className="text-[clamp(26px,3vw,34px)] leading-[1.04] font-bold tracking-[-0.03em] break-words">
              {nome}
            </h1>
            <p className="mt-1.5 text-[#3d3c5e]">
              {NOME_PAPEL[p.papel]} · entrou em {DATA_LONGA.format(new Date(p.criado_em))}
            </p>
          </div>
        </div>
        <dl className="mt-[22px] grid grid-cols-3 gap-3 border-t-2 border-dashed border-fundo/20 pt-4">
          <div>
            <dt className="text-xs text-[#5b5a7a]">Estação atual</dt>
            <dd className="font-display text-lg font-bold">{atual ? codigoDoModulo(atual.id) : '–'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#5b5a7a]">Módulos</dt>
            <dd className="font-display text-lg font-bold">
              {t.modulosConcluidos}/{t.modulos}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5b5a7a]">Desafios</dt>
            <dd className="font-display text-lg font-bold">
              {t.desafiosConcluidos}/{t.desafios}
            </dd>
          </div>
        </dl>
        <Link to="/progresso" className="botao mt-5 border-[1.5px] border-fundo text-fundo">
          Ver meu progresso
        </Link>
      </section>

      <section className="cartao bg-cartao-2" aria-labelledby="conta">
        <h2 id="conta" className="mb-1.5 text-xl font-bold">
          Conta
        </h2>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] text-[15px]">
          <dt className="border-b border-linha py-3 pr-4 text-apagado">GitHub</dt>
          <dd className="flex flex-wrap items-center gap-2 border-b border-linha py-3">
            @{p.github} <span className="chip bg-menta/15 text-[#6ff3c8]">conectado</span>
          </dd>
          <dt className="border-b border-linha py-3 pr-4 text-apagado">Nome</dt>
          <dd className="border-b border-linha py-3">{nome}</dd>
          <dt className="py-3 pr-4 text-apagado">Papel</dt>
          <dd className="py-3">{NOME_PAPEL[p.papel]}</dd>
        </dl>
        <button type="button" onClick={sair} className="botao-fantasma mt-4">
          <LogOut aria-hidden className="size-4" /> Sair
        </button>
      </section>
    </div>
  )
}
