import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Barra, Cabecalho, Carregando, ChipStatus, Falha, SeloModulo } from '../componentes/pecas'
import { api } from '../lib/api'
import { AREAS, areaDoModulo } from '../lib/areas'
import { duracao, rotuloStatus, statusDoModulo } from '../lib/progresso'
import type { ModuloResumo } from '../lib/tipos'

function LinhaModulo({ m }: { m: ModuloResumo }) {
  const area = AREAS[areaDoModulo(m.id)]
  const status = statusDoModulo(m)
  const aberto = m.situacao === 'liberado'
  const conteudo = (
    <>
      <SeloModulo moduloId={m.id} concluido={m.concluido} />
      <span className="min-w-0">
        <b className="block truncate font-semibold">{m.titulo}</b>
        <span className="text-[13.5px] text-apagado">
          {area.nome} · {m.semana} · {duracao(m.duracao_min)} · {m.obrigatorios_concluidos} de {m.obrigatorios} desafios
        </span>
      </span>
      <span className="hidden sm:block">
        <Barra
          valor={m.obrigatorios_concluidos}
          total={m.obrigatorios}
          cor={m.concluido ? undefined : area.cor}
          rotulo={`Progresso em ${m.titulo}`}
        />
      </span>
      <ChipStatus status={status}>{rotuloStatus(m)}</ChipStatus>
    </>
  )
  const classe =
    'grid grid-cols-[52px_minmax(0,1fr)_auto] sm:grid-cols-[52px_minmax(0,1fr)_140px_auto] items-center gap-4 rounded-2xl border border-white/20 px-4 py-3.5'
  return (
    <li>
      {aberto ? (
        <Link
          to={`/modulos/${m.id}`}
          className={`${classe} bg-cartao transition duration-200 ease-saida hover:-translate-y-0.5 hover:border-white/40`}
        >
          {conteudo}
        </Link>
      ) : (
        <div className={`${classe} bg-cartao-2 opacity-75`}>{conteudo}</div>
      )}
    </li>
  )
}

export function Trilhas() {
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })
  if (trilhas.isPending) return <Carregando />
  if (trilhas.isError) return <Falha erro={trilhas.error} />

  return (
    <>
      <Cabecalho titulo="Trilhas" sub="A ordem é uma sugestão. Qualquer módulo liberado pode ser feito." />
      {trilhas.data.map((t) => (
        <section key={t.id} aria-labelledby={`trilha-${t.id}`} className="mb-8">
          <h2 id={`trilha-${t.id}`} className="text-[21px] font-bold">
            {t.nome}
          </h2>
          <p className="mt-1 mb-4 text-suave">{t.descricao}</p>
          <ol className="grid gap-2.5">
            {t.modulos.map((m) => (
              <LinhaModulo key={m.id} m={m} />
            ))}
          </ol>
        </section>
      ))}
    </>
  )
}
