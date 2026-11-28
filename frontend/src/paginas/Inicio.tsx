import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { LinhaDaTrilha } from '../componentes/LinhaDaTrilha'
import { Barra, Cabecalho, Carregando, Falha, SeloModulo } from '../componentes/pecas'
import { api } from '../lib/api'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import { dataHora, duracao, proximasPartidas, proximoModulo, totais } from '../lib/progresso'

export function Inicio() {
  const eu = useQuery({ queryKey: ['eu'], queryFn: api.eu })
  const trilhas = useQuery({ queryKey: ['trilhas'], queryFn: api.trilhas })

  if (trilhas.isPending) return <Carregando />
  if (trilhas.isError) return <Falha erro={trilhas.error} />

  const proximo = proximoModulo(trilhas.data)
  const partidas = proximasPartidas(trilhas.data)
  const t = totais(trilhas.data)
  const primeiroNome = eu.data?.nome.split(' ')[0]

  return (
    <>
      <Cabecalho titulo={primeiroNome ? `Oi, ${primeiroNome}` : 'Início'} sub="Seu ponto na trilha e o que vem por aí." />

      <div className="grid gap-4 lg:grid-cols-6">
        <section className="cartao lg:col-span-4" aria-labelledby="continuar">
          {proximo ? (
            <>
              <span className="chip">
                <i aria-hidden className="size-2 rounded-full bg-menta" /> Continue de onde parou
              </span>
              <div className="mt-4 flex items-center gap-4">
                <SeloModulo moduloId={proximo.id} />
                <div className="min-w-0">
                  <h2 id="continuar" className="text-[clamp(22px,2.6vw,30px)] leading-tight font-bold">
                    {proximo.titulo}
                  </h2>
                  <p className="text-sm text-apagado">
                    {AREAS[areaDoModulo(proximo.id)].nome} · {proximo.semana} · {duracao(proximo.duracao_min)}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex-1">
                  <Barra
                    valor={proximo.obrigatorios_concluidos}
                    total={proximo.obrigatorios}
                    cor={AREAS[areaDoModulo(proximo.id)].cor}
                    rotulo={`Progresso em ${codigoDoModulo(proximo.id)}`}
                  />
                </div>
                <span className="text-sm text-suave">
                  {proximo.obrigatorios_concluidos} de {proximo.obrigatorios} desafios
                </span>
              </div>
              <Link to={`/modulos/${proximo.id}`} className="botao-primario mt-5">
                {proximo.obrigatorios_concluidos ? 'Continuar' : 'Começar'} <ArrowRight aria-hidden className="size-4" />
              </Link>
            </>
          ) : (
            <>
              <h2 id="continuar" className="text-2xl font-bold">
                Nada liberado para fazer agora
              </h2>
              <p className="mt-2 text-suave">
                {t.modulosConcluidos && t.modulosConcluidos === t.modulos
                  ? 'Você concluiu todos os módulos. Parabéns!'
                  : 'Quando o próximo módulo abrir, ele aparece aqui.'}
              </p>
            </>
          )}
        </section>

        <section className="cartao flex flex-col justify-center lg:col-span-2" aria-labelledby="resumo">
          <h2 id="resumo" className="text-sm font-normal text-suave">
            Desafios obrigatórios
          </h2>
          <p className="my-1.5 font-display text-[clamp(30px,3.6vw,38px)] leading-none font-bold">
            {t.desafiosConcluidos}
            <span className="text-xl text-apagado"> / {t.desafios}</span>
          </p>
          <Barra valor={t.desafiosConcluidos} total={t.desafios} rotulo="Desafios obrigatórios concluídos" />
          <p className="mt-3 text-sm text-suave">
            {t.modulosConcluidos} de {t.modulos} módulos concluídos
          </p>
        </section>

        {trilhas.data.map((trilha) => (
          <section key={trilha.id} className="cartao lg:col-span-6" aria-labelledby={`linha-${trilha.id}`}>
            <h2 id={`linha-${trilha.id}`} className="text-[21px] font-bold">
              Linha {trilha.nome}
            </h2>
            <ul className="mt-2 mb-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-suave">
              {Object.values(AREAS).map((a) => (
                <li key={a.nome} className="inline-flex items-center gap-1.5">
                  <i aria-hidden className="size-2.5 rounded-[3px]" style={{ background: a.cor }} />
                  {a.nome}
                </li>
              ))}
            </ul>
            <LinhaDaTrilha modulos={trilha.modulos} atual={proximo?.id} />
          </section>
        ))}

        <section className="cartao bg-lateral lg:col-span-6" aria-labelledby="partidas">
          <h2 id="partidas" className="text-[21px] font-bold">
            Próximas partidas
          </h2>
          {partidas.length ? (
            <ol className="mt-3 divide-y divide-linha font-mono text-sm">
              {partidas.map((m) => (
                <li key={m.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                  <span style={{ color: AREAS[areaDoModulo(m.id)].cor }}>{codigoDoModulo(m.id)}</span>
                  <span className="truncate font-sans text-tinta">{m.titulo}</span>
                  <span className="text-dados">{dataHora(m.liberado_em!)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-suave">Nenhum módulo agendado por enquanto.</p>
          )}
        </section>
      </div>
    </>
  )
}
