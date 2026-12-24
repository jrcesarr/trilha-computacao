import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Bilhete } from '../componentes/Bilhete'
import { LegendaAreas, MapaDaLinha } from '../componentes/MapaDaLinha'
import { Partidas } from '../componentes/Partidas'
import { Carregando, Falha } from '../componentes/pecas'
import { api } from '../lib/api'
import { codigoDoModulo } from '../lib/areas'
import { proximoModulo, totais } from '../lib/progresso'

export function Inicio() {
  const eu = useQuery({ queryKey: ['eu'], queryFn: api.eu })
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })
  const atividade = useQuery({ queryKey: ['atividade'], queryFn: api.atividade })
  const proximo = trilhas.data ? proximoModulo(trilhas.data) : null
  const moduloAtual = useQuery({
    queryKey: ['modulo', proximo?.id],
    queryFn: () => api.modulo(proximo!.id),
    enabled: !!proximo,
  })

  if (trilhas.isPending) return <Carregando />
  if (trilhas.isError) return <Falha erro={trilhas.error} />

  const t = totais(trilhas.data)
  const todos = trilhas.data.flatMap((tr) => tr.modulos)
  const principal = trilhas.data.find((tr) => tr.modulos.some((m) => m.id === proximo?.id)) ?? trilhas.data[0]
  const outras = trilhas.data.filter((tr) => tr !== principal)
  const primeiroNome = eu.data?.nome.split(' ')[0]
  const codigo = proximo && codigoDoModulo(proximo.id)
  const faltam = proximo ? proximo.obrigatorios - proximo.obrigatorios_concluidos : 0

  return (
    <div className="grid gap-[18px]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="sobrelinha">
            Linha {principal?.nome ?? 'da trilha'}
            {proximo && ` · ${proximo.semana}`}
          </p>
          <h1 className="mt-2.5 text-[clamp(32px,4.6vw,52px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
            {primeiroNome ? `Oi, ${primeiroNome}.` : 'Oi.'}
            {proximo && ` Bora ${proximo.obrigatorios_concluidos ? 'fechar' : 'começar'} o ${codigo}?`}
          </h1>
        </div>
        <span className="chip bg-menta/15 text-[#6ff3c8]">
          {t.modulosConcluidos} de {t.modulos} módulos concluídos
        </span>
      </header>

      {principal && (
        <section
          aria-labelledby="linha-principal"
          className="rounded-[22px] border border-white/15 bg-fundo-fundo p-[22px] pb-[18px] shadow-[inset_0_1px_0_#ffffff1a,0_24px_50px_-30px_#000]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="chip border border-linha-2 bg-transparent">
                <i aria-hidden className="size-2 rounded-full bg-menta" /> Trilha {principal.nome}
              </span>
              <h2 id="linha-principal" className="mt-3 text-[clamp(22px,2.6vw,30px)] leading-tight font-bold text-balance">
                {proximo
                  ? faltam === 1
                    ? `Falta 1 desafio para fechar o ${codigo}.`
                    : `Faltam ${faltam} desafios para fechar o ${codigo}.`
                  : t.modulosConcluidos && t.modulosConcluidos === t.modulos
                    ? 'Você concluiu todos os módulos. Parabéns!'
                    : 'Nada liberado para fazer agora.'}
              </h2>
              {proximo && <p className="mt-1 text-suave">{proximo.titulo}</p>}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {proximo && (
                <Link to={`/modulos/${proximo.id}`} className="botao-primario">
                  {proximo.obrigatorios_concluidos ? 'Continuar' : 'Começar'} o {codigo}
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              )}
              <Link to="/trilhas" className="botao-fantasma">
                Ver a trilha
              </Link>
            </div>
          </div>
          <div className="mt-3">
            <MapaDaLinha modulos={principal.modulos} atual={proximo?.id} />
          </div>
          <LegendaAreas modulos={principal.modulos} />
        </section>
      )}

      <div className="grid items-start gap-[18px] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <Partidas modulos={todos} atual={moduloAtual.data} carregando={!!proximo && moduloAtual.isPending} />
        <Bilhete
          atividade={atividade.data}
          erro={atividade.isError}
          feitos={t.desafiosConcluidos}
          total={t.desafios}
        />
      </div>

      {outras.map((tr) => (
        <section key={tr.id} className="cartao bg-cartao-2" aria-labelledby={`linha-${tr.id}`}>
          <h2 id={`linha-${tr.id}`} className="text-[21px] font-bold">
            Linha {tr.nome}
          </h2>
          <p className="mt-1 text-sm text-suave">{tr.descricao}</p>
          <div className="mt-3">
            <MapaDaLinha modulos={tr.modulos} />
          </div>
          <LegendaAreas modulos={tr.modulos} />
        </section>
      ))}
    </div>
  )
}
