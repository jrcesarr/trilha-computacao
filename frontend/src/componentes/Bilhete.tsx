import { semanaAtual } from '../lib/atividade'
import type { Atividade } from '../lib/tipos'

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
const DIA_MES = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })

/**
 * O bilhete da semana: um furo para cada dia com alguma tentativa.
 * No canhoto, quanto da trilha (em desafios obrigatórios) já foi feito.
 */
export function Bilhete({
  atividade,
  erro = false,
  feitos,
  total,
}: {
  atividade?: Atividade
  erro?: boolean
  feitos: number
  total: number
}) {
  const semana = atividade && semanaAtual(atividade)
  const pct = total ? Math.round((feitos / total) * 100) : 0
  const ativos = semana?.dias.filter((d) => d.tentativas > 0).length ?? 0

  return (
    <section
      aria-labelledby="bilhete"
      className="relative grid grid-cols-[minmax(0,1fr)_92px] rounded-[18px] bg-bilhete text-fundo shadow-[0_20px_40px_-24px_#000]"
    >
      <div className="p-[18px]">
        <h2 id="bilhete" className="sobrelinha text-[11.5px] text-[#5b5a7a]">
          Bilhete semanal
          {semana?.inicio && ` · semana de ${DIA_MES.format(new Date(semana.inicio))}`}
        </h2>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-4xl leading-none font-bold tracking-tight">{semana?.concluidos ?? '–'}</span>
          <span className="text-sm font-medium text-[#5b5a7a]">
            {semana?.concluidos === 1 ? 'desafio nesta semana' : 'desafios nesta semana'}
          </span>
        </p>

        <ol className="mt-4 grid grid-cols-7 gap-1 text-center" aria-label={`${ativos} de 7 dias com atividade`}>
          {DIAS.map((nome, i) => {
            const dia = semana?.dias[i]
            const furado = !!dia && dia.tentativas > 0
            const hoje = dia?.data === atividade?.hoje
            const futuro = !!dia && !!atividade && dia.data > atividade.hoje
            return (
              <li key={nome} className="grid justify-items-center gap-1">
                <span
                  aria-hidden
                  className={`size-5 rounded-full border-[1.5px] ${
                    furado ? 'border-fundo bg-fundo' : futuro ? 'border-dashed border-fundo/30' : 'border-fundo/40'
                  } ${hoje ? 'ring-2 ring-front ring-offset-2 ring-offset-bilhete' : ''}`}
                />
                <span className={`text-[11px] ${hoje ? 'font-bold text-fundo' : 'text-[#5b5a7a]'}`}>
                  {hoje ? 'hoje' : nome}
                  <span className="sr-only">{furado ? ': com atividade' : ': sem atividade'}</span>
                </span>
              </li>
            )
          })}
        </ol>

        {erro && (
          <p role="alert" className="mt-3 text-[13px] font-semibold text-[#a3302f]">
            Não deu para carregar a atividade da semana.
          </p>
        )}
        <p className="mt-3.5 text-[13px] text-[#3d3c5e]">
          <b>{feitos}</b> desafios no total
          {atividade && (
            <>
              {' '}
              · <b>{atividade.dias_seguidos}</b> {atividade.dias_seguidos === 1 ? 'dia seguido' : 'dias seguidos'}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-col items-center justify-center border-l-2 border-dashed border-fundo/25 px-1.5 py-3 text-center">
        <p className="font-display text-3xl leading-none font-bold tracking-tight">{pct}%</p>
        <p className="mt-1.5 text-xs leading-tight text-[#5b5a7a]">da trilha feita</p>
      </div>

      {/* Os recortes do picote, na cor do fundo da página. */}
      <span aria-hidden className="absolute -top-[11px] right-[81px] size-[22px] rounded-full bg-fundo" />
      <span aria-hidden className="absolute right-[81px] -bottom-[11px] size-[22px] rounded-full bg-fundo" />
    </section>
  )
}
