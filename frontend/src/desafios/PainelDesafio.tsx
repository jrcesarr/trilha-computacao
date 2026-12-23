import { useMutation } from '@tanstack/react-query'
import { CircleCheck, CircleX } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ErroApi } from '../lib/api'
import type { Desafio, Dica as TDica, TentativaResultado, Termo } from '../lib/tipos'
import { codigoDoDesafio } from '../modulo/layoutMapa'
import { Markdown } from '../modulo/Markdown'
import { TIPOS } from '../modulo/tiposDesafio'
import { Alternativas } from './Alternativas'
import { Dica } from './Dica'
import { Associar } from './Associar'
import { CodigoMarcavel } from './Codigo'
import { CodigoVerificacao } from './CodigoVerificacao'
import { Ordenar } from './Ordenar'
import { Repositorio, ResultadoRepositorio } from './Repositorio'
import { SimuladorTerminal } from './SimuladorTerminal'
import { EditorCodigo } from './editor/EditorCodigo'
import { lerCodigoSalvo, salvarCodigo } from './editor/codigoSalvo'
import { montarResposta, rascunhoInicial, type Rascunho } from './logica'

function mensagemDeErro(e: unknown, tipo: Desafio['tipo']): string {
  if (e instanceof ErroApi && e.status === 409) return 'Conclua os desafios anteriores primeiro.'
  if (e instanceof ErroApi && e.status === 401) return 'Sua sessão expirou. Entre de novo.'
  if (e instanceof ErroApi && e.status === 503)
    return tipo === 'repositorio'
      ? 'O GitHub não respondeu agora. Tente de novo em instantes.'
      : 'A conferência está fora do ar agora. Tente de novo mais tarde.'
  // Só estes desafios devolvem mensagens escritas para o bixo ("cole o link do PR...").
  const comMensagem = tipo === 'repositorio' || tipo === 'codigo_verificacao'
  if (comMensagem && e instanceof ErroApi && e.status === 422 && typeof e.detalhe === 'string')
    return e.detalhe.replace(/^resposta inválida: /, '')
  return 'Não deu para enviar. Tente de novo em instantes.'
}

/** Só as falhas achadas aparecem: as que faltam são o que o bixo ainda tem que procurar. */
function achadasTexto(achadas: number, minimo: number): string {
  if (!achadas) return `Nenhum desses códigos é seu. Ache pelo menos ${minimo} falhas.`
  const falta = minimo - achadas
  return `Você achou ${achadas === 1 ? '1 falha' : `${achadas} falhas`}. Falta${falta === 1 ? '' : 'm'} ${falta} para chegar a ${minimo}.`
}

export function PainelDesafio({
  desafio: d,
  termos,
  enviar,
  abrirDica,
  aoCorrigir,
}: {
  desafio: Desafio
  termos: Termo[]
  enviar: (desafioId: string, resposta: unknown) => Promise<TentativaResultado>
  abrirDica: (desafioId: string) => Promise<TDica>
  aoCorrigir: (r: TentativaResultado) => void
}) {
  const [r, setR] = useState<Rascunho>(() => rascunhoInicial(d, d.tipo === 'editor_codigo' ? lerCodigoSalvo(d.id) : null))
  const mudar = (parte: Partial<Rascunho>) => setR((atual) => ({ ...atual, ...parte }))
  const tentativa = useMutation({
    mutationFn: (resposta: unknown) => enviar(d.id, resposta),
    onSuccess: aoCorrigir,
  })
  const resposta = montarResposta(d, r)
  const resultado = tentativa.data
  // Já concluído antes: a explicação vem junto do desafio.
  const explicacao = resultado?.correta ? resultado.explicacao_pos : d.explicacao_pos
  // Trava a resposta enquanto envia e depois do acerto. Depois de um erro, segue livre para tentar de novo.
  const travado = tentativa.isPending || resultado?.correta === true

  function aoEnviar(ev: FormEvent) {
    ev.preventDefault()
    if (resposta !== null) tentativa.mutate(resposta)
  }

  return (
    <form onSubmit={aoEnviar} className="cartao grid grid-cols-[minmax(0,1fr)] gap-5" aria-labelledby={`titulo-${d.id}`}>
      <header>
        <p className="text-sm text-apagado">
          <span className="font-mono">{codigoDoDesafio(d.id)}</span> · {TIPOS[d.tipo].nome}
          {!d.obrigatorio && ' · opcional'}
        </p>
        <h2 id={`titulo-${d.id}`} className="mt-1 text-[21px] font-bold">
          {d.titulo ?? TIPOS[d.tipo].nome}
        </h2>
        <div className="text-suave">
          <Markdown texto={d.enunciado} termos={termos} />
        </div>
      </header>

      {/* Todos os tipos usam botão, input ou select: o fieldset desativado trava todos de uma vez. */}
      <fieldset disabled={travado} className="contents">
        {d.tipo === 'multipla_escolha' && (
          <Alternativas nome={d.id} legenda="Escolha" campos={d} escolhidas={r.escolhidas} aoMudar={(escolhidas) => mudar({ escolhidas })} />
        )}

        {d.tipo === 'critique_resposta' && (
          <>
            <div className="grid gap-3 rounded-xl bg-lateral p-4">
              <p>
                <b className="text-sm text-apagado">Pergunta</b>
                <br />
                {d.pergunta}
              </p>
              <div>
                <b className="text-sm text-apagado">Resposta da IA</b>
                <pre className="mt-1 font-mono text-[13.5px] whitespace-pre-wrap">{d.resposta_ia}</pre>
              </div>
            </div>
            <Alternativas
              nome={d.id}
              // As alternativas são críticas à resposta da IA; "o que está errado?" fazia parecer que era para marcar as falsas.
              legenda={d.analise.multiplas ? 'Quais críticas à resposta da IA estão certas?' : 'Qual crítica à resposta da IA está certa?'}
              campos={d.analise}
              escolhidas={r.escolhidas}
              aoMudar={(escolhidas) => mudar({ escolhidas })}
            />
          </>
        )}

        {d.tipo === 'ordenar' && <Ordenar blocos={d.blocos} ordem={r.ordem} aoMudar={(ordem) => mudar({ ordem })} />}

        {d.tipo === 'associar' && (
          <Associar esquerda={d.esquerda} direita={d.direita} repete={d.direita_repete} pares={r.pares} aoMudar={(pares) => mudar({ pares })} />
        )}

        {d.tipo === 'encontre_problema' && (
          <>
            <div>
              <p className="mb-2 text-sm text-suave">Clique na linha (ou linhas) com o problema</p>
              <CodigoMarcavel codigo={d.codigo} linguagem={d.linguagem} marcadas={r.linhas} aoMudar={(linhas) => mudar({ linhas })} />
            </div>
            {d.motivo && (
              <Alternativas
                nome={d.id}
                legenda="Por que é um problema?"
                campos={d.motivo}
                escolhidas={r.escolhidas}
                aoMudar={(escolhidas) => mudar({ escolhidas })}
              />
            )}
          </>
        )}

        {d.tipo === 'numerica' && (
          <label className="grid max-w-xs gap-2 text-sm text-suave">
            Sua resposta
            <input
              inputMode="decimal"
              value={r.valor}
              onChange={(e) => mudar({ valor: e.target.value })}
              className="min-h-11 rounded-xl border border-linha-2 bg-lateral px-3 font-mono text-tinta"
            />
          </label>
        )}

        {d.tipo === 'repositorio' && (
          <Repositorio
            modelo={d.repositorio_modelo}
            verificacoes={d.verificacoes}
            jobDoCi={d.job_do_ci}
            url={r.url}
            aoMudar={(url) => mudar({ url })}
          />
        )}
      </fieldset>

      {d.tipo === 'codigo_verificacao' && (
        <CodigoVerificacao
          comoObter={d.como_obter}
          termos={termos}
          quantos={d.quantos_codigos}
          minimo={d.minimo_codigos}
          codigo={r.valor}
          aoMudar={(valor) => mudar({ valor })}
        />
      )}

      {d.tipo === 'simulador_terminal' && (
        <SimuladorTerminal cenario={d.cenario} termos={termos} comandos={r.comandos} aoMudar={(comandos) => mudar({ comandos })} />
      )}

      {d.tipo === 'editor_codigo' && (
        <EditorCodigo
          linguagem={d.linguagem}
          codigo={r.codigo}
          codigoInicial={d.codigo_inicial}
          testes={d.codigo_testes}
          pagina={d.pagina}
          execucao={r.testado?.codigo === r.codigo ? r.testado.execucao : null}
          aoMudar={(codigo) => {
            mudar({ codigo })
            salvarCodigo(d.id, codigo)
          }}
          aoTestar={(codigo, execucao) => mudar({ testado: { codigo, execucao } })}
        />
      )}

      {d.tem_dica && <Dica desafioId={d.id} termos={termos} abrir={abrirDica} />}

      {!d.suportado ? (
        <p className="rounded-xl bg-lateral p-4 text-suave">Este tipo de desafio chega numa próxima versão do site.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="botao-primario" disabled={resposta === null || travado}>
            {tentativa.isPending ? 'Enviando…' : 'Enviar resposta'}
          </button>
          {tentativa.isError && (
            <p role="alert" className="text-alerta">
              {mensagemDeErro(tentativa.error, d.tipo)}
            </p>
          )}
        </div>
      )}

      <div aria-live="polite">
        {resultado && !resultado.correta && (
          <div className="flex items-start gap-2 rounded-xl border border-alerta/60 bg-alerta/10 p-4">
            <CircleX aria-hidden className="mt-0.5 size-5 flex-none text-alerta" />
            <div>
              {d.tipo === 'repositorio' ? (
                <>
                  Ainda falta uma parte. Ajuste o PR e envie o link de novo.
                  <ResultadoRepositorio partes={resultado.partes} />
                </>
              ) : d.tipo === 'codigo_verificacao' && d.quantos_codigos > 1 ? (
                <>
                  {achadasTexto(Object.keys(resultado.partes).length, d.minimo_codigos)}
                  <ResultadoRepositorio partes={resultado.partes} />
                </>
              ) : d.tipo === 'editor_codigo' ? (
                <>
                  Ainda não. Algum teste não passou.
                  <ResultadoRepositorio partes={resultado.partes} />
                </>
              ) : (
                <>
                  {d.tipo === 'codigo_verificacao' ? 'Esse não é o seu código.' : 'Ainda não.'}{' '}
                  {d.tipo === 'encontre_problema' && d.motivo && resultado.partes.linhas && 'A linha está certa, reveja o motivo.'}
                  {d.tipo === 'encontre_problema' && d.motivo && resultado.partes.motivo && 'O motivo está certo, reveja a linha.'}
                  {' '}Tente de novo.
                </>
              )}
            </div>
          </div>
        )}
        {explicacao && (resultado?.correta || !resultado) && (
          <div className="flex items-start gap-2 rounded-xl border border-menta/60 bg-menta/10 p-4">
            <CircleCheck aria-hidden className="mt-0.5 size-5 flex-none text-menta" />
            <div className="min-w-0 flex-1">
              <b>{resultado?.correta ? 'Acertou!' : 'Você já concluiu este desafio.'}</b>
              <Markdown texto={explicacao} termos={termos} />
            </div>
          </div>
        )}
      </div>
    </form>
  )
}
