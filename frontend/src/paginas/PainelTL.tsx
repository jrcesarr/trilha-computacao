import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, ChevronDown, Lock, Play } from 'lucide-react'
import { useState } from 'react'
import { Barra, Cabecalho, Carregando, Falha, SeloModulo } from '../componentes/pecas'
import { api, ErroApi } from '../lib/api'
import { AREAS, areaDoModulo } from '../lib/areas'
import type { ModuloTL } from '../lib/tipos'
import { amanhaAsOito, mediaAlta, MEDIA_ALTA, paraCampoDataHora, podeVerPainel, rotuloSituacaoTL } from '../lib/tl'
import { codigoDoDesafio } from '../modulo/layoutMapa'

const ESTILO_SITUACAO = {
  liberado: 'bg-front/20 text-[#b5d3ff]',
  agendado: 'bg-dados/15 text-[#ffe0a3]',
  fechado: '',
} as const

function Liberacao({ m }: { m: ModuloTL }) {
  const qc = useQueryClient()
  const [agendando, setAgendando] = useState(false)
  const [confirmarFechar, setConfirmarFechar] = useState(false)
  const [quando, setQuando] = useState('')
  const [minimo, setMinimo] = useState('')
  const mudar = useMutation({
    mutationFn: (liberado_em: string | null) => api.tl.definirLiberacao(m.id, liberado_em),
    onSuccess: () => {
      setAgendando(false)
      setConfirmarFechar(false)
      qc.invalidateQueries({ queryKey: ['tl'] })
      qc.invalidateQueries({ queryKey: ['trilhas'] })
      qc.invalidateQueries({ queryKey: ['modulo', m.id] })
    },
    onError: (erro) => {
      // 409: o módulo abriu enquanto a página estava parada. Atualiza o cartão.
      if (erro instanceof ErroApi && erro.status === 409) {
        setAgendando(false)
        qc.invalidateQueries({ queryKey: ['tl'] })
      }
    },
  })

  function abrirAgendamento() {
    setQuando(paraCampoDataHora(m.situacao === 'agendado' ? new Date(m.liberado_em!) : amanhaAsOito()))
    setMinimo(paraCampoDataHora(new Date()))
    setAgendando(true)
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {m.situacao !== 'liberado' && (
        <button type="button" className="botao-primario min-h-10 px-3.5 text-sm" disabled={mudar.isPending} onClick={() => mudar.mutate('agora')}>
          <Play aria-hidden className="size-4" /> Liberar agora
        </button>
      )}
      {m.situacao === 'liberado' ? null : agendando ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            mudar.mutate(new Date(quando).toISOString())
          }}
        >
          <label className="sr-only" htmlFor={`quando-${m.id}`}>
            Data e hora para abrir {m.titulo}
          </label>
          <input
            id={`quando-${m.id}`}
            type="datetime-local"
            required
            min={minimo}
            value={quando}
            onChange={(e) => setQuando(e.target.value)}
            className="min-h-10 rounded-xl border border-linha-2 bg-lateral px-3 text-sm [color-scheme:dark]"
          />
          <button type="submit" className="botao-primario min-h-10 px-3.5 text-sm" disabled={mudar.isPending}>
            Agendar
          </button>
          <button type="button" className="botao-fantasma min-h-10 px-3.5 text-sm" onClick={() => setAgendando(false)}>
            Cancelar
          </button>
        </form>
      ) : (
        <button type="button" className="botao-fantasma min-h-10 px-3.5 text-sm" onClick={abrirAgendamento}>
          <CalendarClock aria-hidden className="size-4" /> {m.situacao === 'agendado' ? 'Reagendar' : 'Agendar'}
        </button>
      )}
      {m.situacao !== 'fechado' &&
        (confirmarFechar ? (
          <span className="flex items-center gap-2 text-sm">
            {m.situacao === 'liberado' ? 'Os bixos deixam de ver o módulo.' : 'Cancela o agendamento.'}
            <button type="button" className="botao min-h-10 bg-alerta px-3.5 text-sm text-fundo" disabled={mudar.isPending} onClick={() => mudar.mutate(null)}>
              Fechar
            </button>
            <button type="button" className="botao-fantasma min-h-10 px-3.5 text-sm" onClick={() => setConfirmarFechar(false)}>
              Manter
            </button>
          </span>
        ) : (
          <button type="button" className="botao-fantasma min-h-10 px-3.5 text-sm" onClick={() => setConfirmarFechar(true)}>
            <Lock aria-hidden className="size-4" /> Fechar
          </button>
        ))}
      {mudar.isError && (
        <p role="alert" className="w-full text-sm text-alerta">
          {mudar.error instanceof ErroApi && mudar.error.status === 409
            ? 'O módulo já está liberado. Feche antes de agendar.'
            : 'Não deu para salvar. Tente de novo.'}
        </p>
      )}
    </div>
  )
}

function Estatisticas({ m, bixos }: { m: ModuloTL; bixos: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">Desafios de {m.titulo}</caption>
        <thead className="text-apagado">
          <tr>
            <th className="py-2 pr-3 font-medium">Desafio</th>
            <th className="px-3 py-2 font-medium">Concluíram</th>
            <th className="px-3 py-2 font-medium">Tentaram</th>
            <th className="py-2 pl-3 font-medium">Média de tentativas</th>
          </tr>
        </thead>
        <tbody>
          {m.desafios.map((d) => (
            <tr key={d.id} className="border-t border-linha">
              <td className="py-2 pr-3">
                <span className="font-mono text-apagado">{codigoDoDesafio(d.id)}</span> {d.titulo ?? ''}
                {!d.obrigatorio && <span className="chip ml-2">opcional</span>}
              </td>
              <td className="px-3 py-2">
                {d.concluiram}
                <span className="text-apagado"> / {bixos}</span>
              </td>
              <td className="px-3 py-2">{d.tentaram}</td>
              <td className={`py-2 pl-3 ${mediaAlta(d.media_tentativas) ? 'font-semibold text-alerta' : ''}`}>
                {d.tentaram ? d.media_tentativas.toLocaleString('pt-BR') : '–'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-apagado">Em vermelho: média acima de {MEDIA_ALTA} tentativas até acertar. Só contam bixos.</p>
    </div>
  )
}

function CartaoModulo({ m, bixos, podeLiberar }: { m: ModuloTL; bixos: number; podeLiberar: boolean }) {
  const [aberto, setAberto] = useState(false)
  const area = AREAS[areaDoModulo(m.id)]
  return (
    <li className="cartao grid gap-4">
      <div className="grid items-center gap-4 md:grid-cols-[52px_minmax(0,1fr)_200px]">
        <SeloModulo moduloId={m.id} />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold">{m.titulo}</h2>
          <span className={`chip mt-1 ${ESTILO_SITUACAO[m.situacao]}`}>{rotuloSituacaoTL(m)}</span>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-suave">
            {m.concluiram} de {bixos} bixos concluíram
          </p>
          <Barra valor={m.concluiram} total={bixos} cor={area.cor} rotulo={`Bixos que concluíram ${m.titulo}`} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {podeLiberar ? <Liberacao m={m} /> : <span />}
        <button
          type="button"
          aria-expanded={aberto}
          onClick={() => setAberto((a) => !a)}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-suave hover:bg-white/10"
        >
          {aberto ? 'Esconder desafios' : 'Ver desafios'}
          <ChevronDown aria-hidden className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {aberto && <Estatisticas m={m} bixos={bixos} />}
    </li>
  )
}

export function PainelTL() {
  const eu = useQuery({ queryKey: ['eu'], queryFn: api.eu })
  const podeVer = podeVerPainel(eu.data?.papel)
  const turma = useQuery({ queryKey: ['tl', 'turma'], queryFn: api.tl.turma, enabled: podeVer })
  const modulos = useQuery({ queryKey: ['tl', 'modulos'], queryFn: api.tl.modulos, enabled: podeVer })

  if (eu.isPending) return <Carregando />
  if (eu.isError) return <Falha erro={eu.error} />
  if (!podeVer)
    return (
      <div className="cartao">
        <h1 className="text-2xl font-bold">Só para a gestão da trilha</h1>
        <p className="mt-2 text-suave">Esta página mostra o andamento da turma. Ela abre para o Tech Lead, os gerentes e o diretor.</p>
      </div>
    )
  if (modulos.isPending || turma.isPending) return <Carregando />
  if (modulos.isError) return <Falha erro={modulos.error} />
  if (turma.isError) return <Falha erro={turma.error} />

  const bixos = turma.data.bixos
  const ehTL = eu.data.papel === 'tl'
  return (
    <>
      <Cabecalho
        titulo={ehTL ? 'Painel do TL' : 'Painel da turma'}
        sub={`${bixos} ${bixos === 1 ? 'bixo' : 'bixos'} e ${turma.data.monitores} ${turma.data.monitores === 1 ? 'monitor' : 'monitores'} na plataforma.${ehTL ? '' : ' Só o Tech Lead libera, agenda ou fecha módulos.'}`}
      />
      <ol className="grid gap-4">
        {modulos.data.map((m) => (
          <CartaoModulo key={m.id} m={m} bixos={bixos} podeLiberar={ehTL} />
        ))}
      </ol>
    </>
  )
}
