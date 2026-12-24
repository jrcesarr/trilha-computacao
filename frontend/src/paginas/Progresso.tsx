import { useQuery } from '@tanstack/react-query'
import { Carregando, Falha } from '../componentes/pecas'
import { api } from '../lib/api'
import { nivel } from '../lib/atividade'
import { AREAS, areaDoModulo, codigoDoModulo, type Area } from '../lib/areas'
import { totais } from '../lib/progresso'
import type { DiaAtividade, ModuloResumo } from '../lib/tipos'

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
const DIA_MES = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })

const COR_NIVEL = ['#ffffff14', '#2fd3a055', '#2fd3a0aa', '#2fd3a0']

function Numero({ titulo, valor, nota, cor }: { titulo: string; valor: string; nota: string; cor?: string }) {
  return (
    <div className="px-1 py-[18px]">
      <dt className="text-sm text-suave">{titulo}</dt>
      <dd>
        <span className="my-2 block font-display text-[40px] leading-none font-bold" style={{ color: cor }}>
          {valor}
        </span>
        <span className="text-[13.5px] text-apagado">{nota}</span>
      </dd>
    </div>
  )
}

/** Uma linha: as estações dela, cheias quando concluídas, brancas quando começadas. */
function LinhaDaArea({ nome, cor, modulos }: { nome: string; cor: string; modulos: ModuloResumo[] }) {
  const feitos = modulos.reduce((s, m) => s + m.obrigatorios_concluidos, 0)
  const total = modulos.reduce((s, m) => s + m.obrigatorios, 0)
  const ultimo = modulos.findLastIndex((m) => m.obrigatorios_concluidos > 0)
  const preenchido = modulos.length > 1 && ultimo > 0 ? ultimo / (modulos.length - 1) : 0
  return (
    <li>
      <div className="mb-2.5 flex justify-between gap-2.5 text-[14.5px]">
        <span className="flex items-center gap-2 whitespace-nowrap">
          <i aria-hidden className="h-1.5 w-4 rounded-[3px]" style={{ background: cor }} />
          {nome}
        </span>
        <span className="font-mono text-[13px] text-suave">
          {feitos}/{total}
          <span className="sr-only"> desafios</span>
        </span>
      </div>
      <div className="relative flex justify-between px-0.5">
        <span aria-hidden className="absolute inset-x-2 top-2 h-1 rounded-sm opacity-35" style={{ background: cor }} />
        <span
          aria-hidden
          className="absolute top-2 left-2 h-1 rounded-sm"
          style={{ background: cor, width: `calc((100% - 16px) * ${preenchido})` }}
        />
        {modulos.map((m) => (
          <span key={m.id} className="relative grid justify-items-center gap-1">
            <span
              aria-hidden
              className="size-5 rounded-full border-[3px] shadow-[0_0_0_3px_var(--color-cartao-2)]"
              style={{
                background: m.concluido ? cor : m.obrigatorios_concluidos ? '#fff' : 'var(--color-cartao-2)',
                borderColor: m.obrigatorios_concluidos ? cor : '#ffffff40',
              }}
            />
            <span className="font-mono text-[11px] text-apagado">{codigoDoModulo(m.id)}</span>
          </span>
        ))}
      </div>
    </li>
  )
}

function MapaDeCalor({ dias, hoje }: { dias: DiaAtividade[]; hoje: string }) {
  const ativos = dias.filter((d) => d.tentativas > 0).length
  return (
    <>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-apagado" aria-hidden>
        {DIAS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div
        aria-hidden
        className="mt-1.5 grid grid-cols-7 gap-1.5"
      >
        {dias.map((d) => {
          const futuro = d.data > hoje
          return (
            <span
              key={d.data}
              title={
                futuro
                  ? undefined
                  : `${DIA_MES.format(new Date(d.data))}: ${d.tentativas} tentativa${d.tentativas === 1 ? '' : 's'}, ${d.concluidos} concluído${d.concluidos === 1 ? '' : 's'}`
              }
              className={`aspect-square rounded-md ${futuro ? 'border border-dashed border-white/10' : ''} ${
                d.data === hoje ? 'ring-2 ring-white/70' : ''
              }`}
              style={{ background: futuro ? 'transparent' : COR_NIVEL[nivel(d.tentativas)] }}
            />
          )
        })}
      </div>
      {/* O mesmo conteúdo em texto, para quem não vê as cores. */}
      <ul className="sr-only">
        <li>{ativos} dias com atividade nas últimas 6 semanas.</li>
        {Array.from({ length: dias.length / 7 }, (_, s) => {
          const semana = dias.slice(s * 7, s * 7 + 7).filter((d) => d.data <= hoje)
          const t = semana.reduce((n, d) => n + d.tentativas, 0)
          const c = semana.reduce((n, d) => n + d.concluidos, 0)
          const comAtividade = semana.filter((d) => d.tentativas > 0).length
          return (
            <li key={s}>
              Semana de {DIA_MES.format(new Date(dias[s * 7].data))}: {t} tentativas em {comAtividade} dias, {c}{' '}
              concluídos.
            </li>
          )
        })}
      </ul>
      <div aria-hidden className="mt-3 flex items-center justify-end gap-1.5 text-xs text-apagado">
        menos
        {COR_NIVEL.map((c) => (
          <i key={c} className="size-3 rounded-[3px]" style={{ background: c }} />
        ))}
        mais
      </div>
    </>
  )
}

export function Progresso() {
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })
  const atividade = useQuery({ queryKey: ['atividade'], queryFn: api.atividade })

  if (trilhas.isPending || atividade.isPending) return <Carregando />
  if (trilhas.isError) return <Falha erro={trilhas.error} />
  if (atividade.isError) return <Falha erro={atividade.error} />

  const t = totais(trilhas.data)
  const a = atividade.data
  // A trilha principal vira uma linha por área; cada trilha extra vira uma linha só, para não
  // misturar módulos de trilhas diferentes que caem na mesma área.
  const [principal, ...extras] = trilhas.data
  const modulos = principal?.modulos ?? []
  const areas = (Object.keys(AREAS) as Area[]).filter((ar) => modulos.some((m) => areaDoModulo(m.id) === ar))

  return (
    <>
      <header className="mb-[22px]">
        <p className="sobrelinha">Diário de viagem</p>
        <h1 className="mt-2.5 text-[clamp(30px,4.4vw,48px)] leading-[1.04] font-bold tracking-[-0.035em] text-balance">
          Você já fez {t.desafiosConcluidos} dos {t.desafios} desafios.
        </h1>
        <p className="mt-2.5 text-suave">Contando os desafios obrigatórios de todas as trilhas.</p>
      </header>

      <dl className="mb-[22px] grid border-y border-linha sm:grid-cols-3">
        <Numero
          titulo="Média de tentativas"
          valor={a.media_tentativas === null ? '–' : a.media_tentativas.toLocaleString('pt-BR')}
          nota="até acertar cada desafio"
        />
        <Numero
          titulo="Dicas abertas"
          valor={String(a.dicas_abertas)}
          nota={`no total, com ${a.concluidos} ${a.concluidos === 1 ? 'desafio concluído' : 'desafios concluídos'}`}
        />
        <Numero
          titulo="Dias seguidos"
          valor={String(a.dias_seguidos)}
          nota={`melhor sequência: ${a.melhor_sequencia}`}
          cor="var(--color-fundamentos)"
        />
      </dl>

      <div className="grid items-start gap-[18px] lg:grid-cols-2">
        <section className="cartao bg-cartao-2" aria-labelledby="por-linha">
          <h2 id="por-linha" className="text-xl font-bold">
            Por linha
          </h2>
          <ul className="mt-[18px] grid gap-5">
            {areas.map((ar) => (
              <LinhaDaArea
                key={ar}
                nome={AREAS[ar].nome}
                cor={AREAS[ar].cor}
                modulos={modulos.filter((m) => areaDoModulo(m.id) === ar)}
              />
            ))}
            {extras.map((tr) => (
              <LinhaDaArea key={tr.id} nome={`Trilha ${tr.nome}`} cor="var(--color-suave)" modulos={tr.modulos} />
            ))}
          </ul>
        </section>

        <section className="cartao bg-cartao-2" aria-labelledby="semanas">
          <h2 id="semanas" className="text-xl font-bold">
            Últimas 6 semanas
          </h2>
          <p className="mt-1 mb-3.5 text-sm text-suave">Cada quadrado é um dia. Mais verde, mais tentativas.</p>
          <div className="max-w-sm">
            <MapaDeCalor dias={a.dias} hoje={a.hoje} />
          </div>
        </section>
      </div>
    </>
  )
}
