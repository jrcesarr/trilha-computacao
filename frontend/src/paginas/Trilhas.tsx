import { useQuery } from '@tanstack/react-query'
import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { Cabecalho, Carregando, ChipStatus, Falha } from '../componentes/pecas'
import { api } from '../lib/api'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import { duracao, proximoModulo, rotuloStatus, statusDoModulo } from '../lib/progresso'
import type { DesafioNoMapa, ModuloResumo } from '../lib/tipos'
import { codigoDoDesafio } from '../modulo/layoutMapa'

const aberto = (m: ModuloResumo) => m.situacao === 'liberado' || m.concluido

/** O trilho à esquerda: um pedaço da linha vertical, na cor da área. */
function Trilho({ cor, apagado, de = '0', ate = '0' }: { cor: string; apagado: boolean; de?: string; ate?: string }) {
  return (
    <span
      aria-hidden
      className="absolute left-[31px] w-1.5"
      style={{ top: de, bottom: ate, background: cor, opacity: apagado ? 0.3 : 1 }}
    />
  )
}

/** A estação: cheia se concluída, branca com anel se é a atual, com anel se aberta, apagada se fechada. */
function Estacao({ m, atual, cor }: { m: ModuloResumo; atual: boolean; cor: string }) {
  if (codigoDoModulo(m.id).startsWith('E')) {
    return (
      <span
        aria-hidden
        className="relative h-5 w-[34px] justify-self-center rounded-full border-[3px] shadow-[0_0_0_4px_var(--color-fundo)]"
        style={{
          background: m.concluido ? '#fff' : 'var(--color-fundo)',
          borderColor: m.concluido ? 'var(--color-fundo)' : aberto(m) ? cor : '#ffffff40',
        }}
      />
    )
  }
  const tamanho = atual ? 28 : aberto(m) ? 20 : 18
  return (
    <span
      aria-hidden
      className="relative justify-self-center rounded-full shadow-[0_0_0_4px_var(--color-fundo)]"
      style={{
        width: tamanho,
        height: tamanho,
        background: atual ? '#fff' : m.concluido ? cor : 'var(--color-fundo)',
        border: m.concluido && !atual ? 'none' : `${atual ? 6 : aberto(m) ? 4 : 3}px solid ${aberto(m) ? cor : '#ffffff40'}`,
      }}
    />
  )
}

/** D1, D2… do módulo atual: cheio = concluído, com borda = disponível, tracejado = bloqueado. */
function ChipsDesafios({ desafios }: { desafios: DesafioNoMapa[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Desafios do módulo">
      {desafios.map((d) => (
        <li
          key={d.desafio.id}
          className={`grid h-[26px] min-w-8 place-items-center rounded-[7px] border-[1.5px] px-1 font-mono text-[11.5px] font-semibold ${
            d.estado === 'concluido'
              ? 'border-menta bg-menta text-fundo'
              : d.estado === 'disponivel'
                ? 'border-front text-[#b5d3ff]'
                : 'border-dashed border-white/25 text-apagado'
          }`}
        >
          {codigoDoDesafio(d.desafio.id)}
          <span className="sr-only">
            {d.estado === 'concluido' ? ' concluído' : d.estado === 'disponivel' ? ' disponível' : ' bloqueado'}
          </span>
        </li>
      ))}
    </ul>
  )
}

function LinhaModulo({ m, atual, ultimo, desafios }: { m: ModuloResumo; atual: boolean; ultimo: boolean; desafios?: DesafioNoMapa[] }) {
  const area = AREAS[areaDoModulo(m.id)]
  const status = statusDoModulo(m)
  const conteudo = (
    <>
      <Estacao m={m} atual={atual} cor={area.cor} />
      <div className="min-w-0">
        <span className="flex flex-wrap items-baseline gap-x-2.5">
          <span className="font-mono text-[13px] font-semibold" style={{ color: area.cor }}>
            {codigoDoModulo(m.id)}
          </span>
          <b className={`font-display text-[19px] leading-tight font-semibold ${aberto(m) ? 'text-white' : 'text-suave'}`}>
            {m.titulo}
          </b>
        </span>
        <span className="mt-0.5 block text-[13.5px] text-apagado">
          {area.nome} · {duracao(m.duracao_min)} · {m.obrigatorios_concluidos} de {m.obrigatorios} desafios
        </span>
        {atual && desafios && (
          <div className="mt-3 flex flex-wrap items-center gap-3.5">
            <ChipsDesafios desafios={desafios} />
            <span className="text-sm font-semibold text-white underline underline-offset-3">Continuar →</span>
          </div>
        )}
      </div>
      <span className="flex items-center gap-3">
        <span className="hidden font-mono text-[13px] text-suave sm:inline">
          {m.obrigatorios_concluidos}/{m.obrigatorios}
        </span>
        <ChipStatus status={status}>{rotuloStatus(m)}</ChipStatus>
      </span>
    </>
  )
  const classe = `relative grid grid-cols-[68px_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-2xl py-3 pr-3.5 ${
    atual ? 'bg-cartao/40' : ''
  }`
  return (
    <li className="relative">
      <Trilho cor={area.cor} apagado={!aberto(m)} ate={ultimo ? '50%' : '0'} />
      {m.situacao === 'liberado' ? (
        <Link to={`/modulos/${m.id}`} className={`${classe} transition-colors duration-200 hover:bg-white/5`}>
          {conteudo}
        </Link>
      ) : (
        <div className={classe}>{conteudo}</div>
      )}
    </li>
  )
}

export function Trilhas() {
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })
  const [escolhida, setEscolhida] = useState<string>()
  const proximo = trilhas.data ? proximoModulo(trilhas.data) : null
  const moduloAtual = useQuery({
    queryKey: ['modulo', proximo?.id],
    queryFn: () => api.modulo(proximo!.id),
    enabled: !!proximo,
  })

  if (trilhas.isPending) return <Carregando />
  if (trilhas.isError) return <Falha erro={trilhas.error} />

  // Sem escolha, abre a trilha do módulo em andamento (a mesma que o Início destaca).
  const t =
    trilhas.data.find((tr) => tr.id === escolhida) ??
    trilhas.data.find((tr) => tr.modulos.some((m) => m.id === proximo?.id)) ??
    trilhas.data[0]

  return (
    <>
      <Cabecalho titulo="Trilhas" sub="Os módulos abrem ao longo do treinamento. A ordem é uma sugestão.">
        {trilhas.data.length > 1 && (
          <div role="group" aria-label="Escolher trilha" className="inline-flex overflow-hidden rounded-xl border border-linha-2 bg-lateral">
            {trilhas.data.map((tr) => (
              <button
                key={tr.id}
                type="button"
                aria-pressed={tr === t}
                onClick={() => setEscolhida(tr.id)}
                className={`min-h-10 px-3.5 text-sm ${tr === t ? 'bg-cartao text-white' : 'text-suave hover:text-white'}`}
              >
                {tr.nome}
              </button>
            ))}
          </div>
        )}
      </Cabecalho>

      {t && (
        <section aria-labelledby={`trilha-${t.id}`}>
          <h2 id={`trilha-${t.id}`} className="text-[21px] font-bold">
            {t.nome}
          </h2>
          <p className="mt-1 mb-2 text-suave">{t.descricao}</p>
          <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-suave">
            {Object.values(AREAS).map((a) => (
              <li key={a.nome} className="inline-flex items-center gap-2">
                <i aria-hidden className="h-1.5 w-4 rounded-[3px]" style={{ background: a.cor }} />
                {a.nome}
              </li>
            ))}
          </ul>
          <ol>
            {t.modulos.map((m, i) => {
              const novaSemana = m.semana !== t.modulos[i - 1]?.semana
              return (
                <Fragment key={m.id}>
                  {novaSemana && (
                    <li className="relative pt-6 pb-2 pl-[82px]">
                      <Trilho cor={AREAS[areaDoModulo(m.id)].cor} apagado={!aberto(m)} de={i ? '0' : '24px'} />
                      <p className="sobrelinha text-xs">{m.semana}</p>
                    </li>
                  )}
                  <LinhaModulo
                    m={m}
                    atual={m.id === proximo?.id}
                    ultimo={i === t.modulos.length - 1}
                    desafios={m.id === proximo?.id ? moduloAtual.data?.desafios : undefined}
                  />
                </Fragment>
              )
            })}
          </ol>
        </section>
      )}
    </>
  )
}
