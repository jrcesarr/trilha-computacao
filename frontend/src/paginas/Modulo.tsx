import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Barra, Cabecalho, Carregando, ChipStatus, Falha, SeloModulo } from '../componentes/pecas'
import { PainelDesafio } from '../desafios/PainelDesafio'
import { api, ErroApi } from '../lib/api'
import { AREAS, areaDoModulo } from '../lib/areas'
import { duracao } from '../lib/progresso'
import type { Modulo as TModulo, TentativaResultado } from '../lib/tipos'
import { MapaDesafios } from '../modulo/MapaDesafios'
import { Markdown } from '../modulo/Markdown'

export function Modulo() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const modulo = useQuery({ queryKey: ['modulo', id], queryFn: () => api.modulo(id) })
  const [escolhido, setEscolhido] = useState<string>()
  // O painel de partidas do Início manda o desafio na URL (?desafio=...).
  const [busca] = useSearchParams()

  if (modulo.isPending) return <Carregando />
  if (modulo.isError) {
    if (modulo.error instanceof ErroApi && modulo.error.status === 403)
      return (
        <div className="cartao">
          <h1 className="text-2xl font-bold">Este módulo ainda não foi liberado</h1>
          <p className="mt-2 text-suave">Ele aparece aqui assim que o Tech Lead abrir.</p>
          <Link to="/trilhas" className="botao-fantasma mt-4">
            Ver as trilhas
          </Link>
        </div>
      )
    return <Falha erro={modulo.error} />
  }

  const m = modulo.data
  const area = AREAS[areaDoModulo(m.id)]
  const obrigatorios = m.desafios.filter((d) => d.desafio.obrigatorio)
  const feitos = obrigatorios.filter((d) => d.estado === 'concluido').length
  // Sem escolha, abre o primeiro disponível.
  const pedido = m.desafios.find((d) => d.desafio.id === busca.get('desafio'))?.desafio.id
  const selecionado =
    escolhido ?? pedido ?? m.desafios.find((d) => d.estado === 'disponivel')?.desafio.id ?? m.desafios[0]?.desafio.id
  const atual = m.desafios.find((d) => d.desafio.id === selecionado)

  function aoCorrigir(r: TentativaResultado) {
    // Atualiza o mapa na hora com os estados novos e busca o resto (explicações, contagens) em seguida.
    qc.setQueryData<TModulo>(['modulo', id], (velho) =>
      velho && {
        ...velho,
        concluido: r.modulo_concluido,
        desafios: velho.desafios.map((d) => ({ ...d, estado: r.estados[d.desafio.id] ?? d.estado })),
      },
    )
    if (r.correta) {
      qc.invalidateQueries({ queryKey: ['modulo', id] })
      qc.invalidateQueries({ queryKey: ['trilhas'] })
      qc.invalidateQueries({ queryKey: ['atividade'] })
    }
  }

  return (
    <>
      <Cabecalho
        acima={
          <>
            <Link to="/trilhas" className="text-suave hover:text-white">
              Trilhas
            </Link>{' '}
            / {area.nome}
          </>
        }
        titulo={m.titulo}
        sub={`${m.semana} · ${duracao(m.duracao_min)}`}
      >
        <SeloModulo moduloId={m.id} concluido={m.concluido} tamanho={64} />
      </Cabecalho>

      {!m.liberado && (
        <p className="mb-4 rounded-xl border border-dados/50 bg-dados/10 p-3 text-sm">
          Pré-visualização: este módulo ainda não foi liberado para a turma.
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <article className="cartao bg-cartao-2" aria-label="Texto do módulo">
          <Markdown texto={m.texto} termos={m.termos} />
        </article>

        {/* Mapa e desafio numa coluna só, para não esticarem até a altura do texto. */}
        <div className="grid min-w-0 gap-4">
        <section className="cartao min-w-0" aria-labelledby="mapa">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="mapa" className="text-[21px] font-bold">
              Mapa de desafios
            </h2>
            {m.concluido ? (
              <ChipStatus status="concluido">Módulo concluído</ChipStatus>
            ) : (
              <span className="text-sm text-suave">
                {feitos} de {obrigatorios.length} obrigatórios
              </span>
            )}
          </div>
          <div className="mb-4">
            <Barra valor={feitos} total={obrigatorios.length} cor={m.concluido ? undefined : area.cor} rotulo="Desafios obrigatórios concluídos" />
          </div>
          <MapaDesafios desafios={m.desafios} cor={area.cor} selecionado={selecionado} aoSelecionar={setEscolhido} />
        </section>

        {atual && atual.estado !== 'bloqueado' && (
          <PainelDesafio
            key={atual.desafio.id}
            desafio={atual.desafio}
            termos={m.termos}
            enviar={api.tentar}
            abrirDica={api.dica}
            aoCorrigir={aoCorrigir}
          />
        )}
        </div>
      </div>
    </>
  )
}
