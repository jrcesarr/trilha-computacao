import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Desafio, TentativaResultado } from '../lib/tipos'
import { renderizar } from '../testes/renderizar'
import { PainelDesafio } from './PainelDesafio'

vi.mock('./editor/rodarTestes', () => ({
  usaPyodide: () => false,
  rodarTestes: vi.fn().mockResolvedValue({
    resultados: [
      { nome: 'Fica no meio', passou: true },
      { nome: 'Continua no meio', passou: true },
    ],
    console: ['oi do console'],
  }),
}))

vi.mock('../lib/api', async (original) => ({
  ...(await original<typeof import('../lib/api')>()),
  URL_API: 'https://api.trilha.test',
  api: { eu: vi.fn().mockResolvedValue({ id: 'u', nome: 'Ana', github: 'ana', papel: 'bixo' }) },
}))

const comum = {
  titulo: 'Um desafio',
  obrigatorio: true,
  dificuldade: 'facil' as const,
  depende_de: [] as string[],
  enunciado: 'Enunciado',
  tem_dica: false,
  suportado: true,
}

function resultado(extra: Partial<TentativaResultado> = {}): TentativaResultado {
  return { correta: true, partes: {}, explicacao_pos: 'Porque sim.', estados: {}, modulo_concluido: false, ...extra }
}

function montar(desafio: Desafio, r = resultado()) {
  const enviar = vi.fn().mockResolvedValue(r)
  const aoCorrigir = vi.fn()
  const abrirDica = vi.fn().mockResolvedValue({ texto: 'Veja o exemplo.', arquivo: { nome: 'dica.sh', conteudo: 'cd ..' } })
  renderizar(
    <PainelDesafio desafio={desafio} termos={[]} enviar={enviar} abrirDica={abrirDica} aoCorrigir={aoCorrigir} />,
  )
  return { enviar, aoCorrigir, abrirDica }
}

describe('PainelDesafio', () => {
  it('código de verificação mostra o comando com a API e o GitHub de quem está vendo, e envia o código', async () => {
    const { enviar } = montar({
      ...comum,
      id: 'nucleo.M07.D5',
      tipo: 'codigo_verificacao',
      como_obter: '```bash\ncurl -i "{api}/exercicios/http?github={github}"\n```',
      quantos_codigos: 1,
      minimo_codigos: 1,
    })
    expect(await screen.findByText('curl -i "https://api.trilha.test/exercicios/http?github=ana"')).toBeInTheDocument()
    const enviarBotao = screen.getByRole('button', { name: 'Enviar resposta' })
    expect(enviarBotao).toBeDisabled()
    await userEvent.type(screen.getByLabelText('O código que você recebeu'), ' abcd-efgh ')
    await userEvent.click(enviarBotao)
    expect(enviar).toHaveBeenCalledWith('nucleo.M07.D5', { codigo: 'abcd-efgh' })
  })

  it('vários códigos: envia cada um uma vez e diz quantas falhas achou, sem listar as que faltam', async () => {
    const { enviar } = montar(
      {
        ...comum,
        id: 'nucleo.M18.D3',
        tipo: 'codigo_verificacao',
        como_obter: 'Rode o app.',
        quantos_codigos: 6,
        minimo_codigos: 4,
      },
      resultado({ correta: false, partes: { 'Pedido de outra pessoa': true }, explicacao_pos: null }),
    )
    const campo = screen.getByLabelText(/Os códigos que você achou.*pelo menos 4 de 6/)
    await userEvent.type(campo, 'aaaa-bbbb{enter}cccc-dddd, aaaa-bbbb{enter}')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))
    expect(enviar).toHaveBeenCalledWith('nucleo.M18.D3', { codigos: ['aaaa-bbbb', 'cccc-dddd'] })
    expect(await screen.findByText(/Você achou 1 falha\. Faltam 3 para chegar a 4\./)).toBeInTheDocument()
    expect(screen.getByText('Pedido de outra pessoa')).toBeInTheDocument()
  })

  it('simulador de terminal avança só com o comando do passo e envia os comandos aceitos', async () => {
    const { enviar } = montar({
      ...comum,
      id: 'nucleo.M14.D5',
      tipo: 'simulador_terminal',
      cenario: [
        { objetivo: 'Entre na VM', prompt: '$', aceita: ['^ssh ubuntu@1\\.2\\.3\\.4$'], saida: 'Bem-vindo', erro_comum: [] },
        {
          objetivo: 'Atualize a lista de pacotes',
          prompt: 'ubuntu@vm:~$',
          aceita: ['^sudo apt update$'],
          saida: 'Lendo listas...',
          erro_comum: [{ padrao: '^apt update$', mensagem: 'Faltou o sudo.' }],
        },
      ],
    })
    const enviarBotao = screen.getByRole('button', { name: 'Enviar resposta' })
    const campo = screen.getByLabelText('Comando')
    const terminal = screen.getByRole('log', { name: 'Terminal' })
    expect(screen.getByText('Passo 1 de 2')).toBeInTheDocument()

    await userEvent.type(campo, 'ls{Enter}')
    expect(terminal).toHaveTextContent('não cumpre o objetivo')
    await userEvent.type(campo, 'ssh ubuntu@1.2.3.4{Enter}')
    expect(terminal).toHaveTextContent('Bem-vindo')
    expect(screen.getByText('Atualize a lista de pacotes')).toBeInTheDocument()

    await userEvent.type(campo, 'apt update{Enter}')
    expect(terminal).toHaveTextContent('Faltou o sudo.')
    expect(enviarBotao).toBeDisabled()
    // Seta para cima traz o último comando, para corrigir sem redigitar.
    await userEvent.type(campo, '{ArrowUp}')
    expect(campo).toHaveValue('apt update')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'sudo apt update{Enter}')
    expect(screen.getByText(/Cenário completo/)).toBeInTheDocument()
    // Enter no terminal não envia a resposta sozinho.
    expect(enviar).not.toHaveBeenCalled()

    await userEvent.click(enviarBotao)
    expect(enviar).toHaveBeenCalledWith('nucleo.M14.D5', { comandos: ['ssh ubuntu@1.2.3.4', 'sudo apt update'] })

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar' }))
    expect(screen.getByText('Passo 1 de 2')).toBeInTheDocument()
    expect(terminal).toBeEmptyDOMElement()
  })

  it('múltipla escolha envia a alternativa e mostra a explicação no acerto', async () => {
    const { enviar, aoCorrigir } = montar({
      ...comum,
      id: 'nucleo.M01.D1',
      tipo: 'multipla_escolha',
      multiplas: false,
      alternativas: [
        { id: 'a', texto: 'cd /projeto' },
        { id: 'b', texto: 'cd projeto' },
      ],
    })
    const enviarBotao = screen.getByRole('button', { name: 'Enviar resposta' })
    expect(enviarBotao).toBeDisabled()

    await userEvent.click(screen.getByLabelText('cd projeto'))
    await userEvent.click(enviarBotao)

    expect(enviar).toHaveBeenCalledWith('nucleo.M01.D1', { escolhidas: ['b'] })
    expect(await screen.findByText('Acertou!')).toBeInTheDocument()
    expect(screen.getByText('Porque sim.')).toBeInTheDocument()
    expect(aoCorrigir).toHaveBeenCalled()
  })

  it('ordenar envia a ordem depois de mover', async () => {
    const { enviar } = montar({
      ...comum,
      id: 'd',
      tipo: 'ordenar',
      blocos: [
        { id: 'b', texto: 'cd trilha' },
        { id: 'a', texto: 'mkdir trilha' },
      ],
    })
    await userEvent.click(screen.getByRole('button', { name: 'Subir mkdir trilha' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))
    expect(enviar).toHaveBeenCalledWith('d', { ordem: ['a', 'b'] })
  })

  it('associar envia os pares escolhidos', async () => {
    const { enviar } = montar({ ...comum, id: 'd', tipo: 'associar', esquerda: ['pwd', 'ls'], direita: ['Lista', 'Mostra'], direita_repete: false })
    await userEvent.selectOptions(screen.getByLabelText('pwd'), 'Mostra')
    await userEvent.selectOptions(screen.getByLabelText('ls'), 'Lista')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))
    expect(enviar).toHaveBeenCalledWith('d', { pares: { pwd: 'Mostra', ls: 'Lista' } })
  })

  it('associar com respostas repetidas deixa usar a mesma opção de novo', async () => {
    const { enviar } = montar({
      ...comum,
      id: 'd',
      tipo: 'associar',
      esquerda: ['Commit errado já na main', 'Segredo já enviado'],
      direita: ['revert', 'reset'],
      direita_repete: true,
    })
    await userEvent.selectOptions(screen.getByLabelText('Commit errado já na main'), 'revert')
    await userEvent.selectOptions(screen.getByLabelText('Segredo já enviado'), 'revert')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))
    expect(enviar).toHaveBeenCalledWith('d', {
      pares: { 'Commit errado já na main': 'revert', 'Segredo já enviado': 'revert' },
    })
  })

  it('encontre o problema diz qual parte rever', async () => {
    const { enviar } = montar(
      {
        ...comum,
        id: 'd',
        tipo: 'encontre_problema',
        codigo: 'import x\nKEY = "sk"\n',
        linguagem: 'python',
        motivo: { multiplas: false, alternativas: [{ id: 'a', texto: 'Vaza a chave' }] },
      },
      resultado({ correta: false, partes: { linhas: true, motivo: false }, explicacao_pos: null }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Linha 2' }))
    await userEvent.click(screen.getByLabelText('Vaza a chave'))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))

    expect(enviar).toHaveBeenCalledWith('d', { linhas: [2], motivo: ['a'] })
    expect(await screen.findByText(/A linha está certa, reveja o motivo/)).toBeInTheDocument()
    expect(screen.queryByText('Acertou!')).toBeNull()
  })

  const encontre: Desafio = { ...comum, id: 'd', tipo: 'encontre_problema', codigo: 'import x\nKEY = "sk"\n', linguagem: 'python', motivo: null }

  it('depois do acerto, a resposta trava', async () => {
    montar(encontre)
    await userEvent.click(screen.getByRole('button', { name: 'Linha 2' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))

    expect(await screen.findByText('Acertou!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Linha 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Linha 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Enviar resposta' })).toBeDisabled()
  })

  it('depois do erro, dá para mudar a resposta e tentar de novo', async () => {
    montar(encontre, resultado({ correta: false, partes: { linhas: false }, explicacao_pos: null }))
    await userEvent.click(screen.getByRole('button', { name: 'Linha 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar resposta' }))

    expect(await screen.findByText(/Tente de novo/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Linha 2' }))
    expect(screen.getByRole('button', { name: 'Linha 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Enviar resposta' })).toBeEnabled()
  })

  it('repositório com vários jobs e regras da main diz o que vai conferir', () => {
    montar({
      ...comum,
      id: 'd',
      tipo: 'repositorio',
      repositorio_modelo: 'comp/trilha-ci-m15',
      verificacoes: ['ci_verde', 'main_exige_review', 'main_exige_ci'],
      job_do_ci: ['back', 'front'],
    })
    expect(screen.getByText(/O CI tem os jobs/)).toHaveTextContent('O CI tem os jobs back e front, e todos passaram')
    expect(screen.getByText('A main só aceita PR, com pelo menos uma aprovação')).toBeInTheDocument()
    expect(screen.getByText('A main exige o CI verde para o merge')).toBeInTheDocument()
  })

  it('repositório envia o link e mostra o que falta', async () => {
    const { enviar } = montar(
      {
        ...comum,
        id: 'd',
        tipo: 'repositorio',
        repositorio_modelo: 'comp/trilha-git-m2',
        verificacoes: ['nao_da_main', 'ci_verde'],
      },
      resultado({ correta: false, partes: { autor: true, repositorio: true, nao_da_main: true, ci_verde: false } }),
    )
    expect(screen.getByRole('link', { name: /github.com\/comp\/trilha-git-m2/ })).toHaveAttribute(
      'href',
      'https://github.com/comp/trilha-git-m2',
    )
    const botao = screen.getByRole('button', { name: 'Enviar resposta' })
    await userEvent.type(screen.getByLabelText('Link do seu PR'), 'github.com/x')
    expect(botao).toBeDisabled()

    await userEvent.clear(screen.getByLabelText('Link do seu PR'))
    await userEvent.type(screen.getByLabelText('Link do seu PR'), 'https://github.com/comp/trilha-git-m2/pull/7')
    await userEvent.click(botao)

    expect(enviar).toHaveBeenCalledWith('d', { url: 'https://github.com/comp/trilha-git-m2/pull/7' })
    const lista = await screen.findByRole('list', { name: 'Resultado da conferência' })
    expect(lista).toHaveTextContent('O CI passou')
    expect(screen.getAllByLabelText('falta')).toHaveLength(1)
  })

  it('dica só abre quando a pessoa pede', async () => {
    const { abrirDica } = montar({ ...comum, id: 'd', tipo: 'numerica', tem_dica: true })
    expect(abrirDica).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Ver dica' }))
    expect(abrirDica).toHaveBeenCalledWith('d')
    const dica = await screen.findByRole('complementary', { name: 'Dica' })
    expect(dica).toHaveTextContent('Veja o exemplo.')
    expect(dica).toHaveTextContent('dica.sh')
  })

  it('sem dica, sem botão', () => {
    montar({ ...comum, id: 'd', tipo: 'numerica' })
    expect(screen.queryByRole('button', { name: 'Ver dica' })).toBeNull()
  })

  it('tipo ainda não suportado avisa e não tem botão', () => {
    montar({ ...comum, id: 'd', tipo: 'numerica', suportado: false })
    expect(screen.getByText(/chega numa próxima versão/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enviar resposta' })).toBeNull()
  })

  it('editor: roda os testes, mostra o resultado e só deixa enviar quando passam', async () => {
    localStorage.clear()
    const { enviar } = montar({
      ...comum,
      id: 'nucleo.M03.D3',
      tipo: 'editor_codigo',
      linguagem: 'html',
      pagina: null,
      codigo_inicial: '<main></main>',
      codigo_testes: "teste('Fica no meio', () => {})",
    })
    const campo = screen.getByRole('textbox', { name: /Seu código/ })
    expect(campo).toHaveValue('<main></main>')
    const enviarBotao = screen.getByRole('button', { name: 'Enviar resposta' })
    expect(enviarBotao).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: /Rodar testes/ }))
    const lista = await screen.findByRole('list', { name: 'Resultado dos testes' })
    expect(lista).toHaveTextContent('Continua no meio')
    expect(screen.getByLabelText('Saída do console')).toHaveTextContent('oi do console')
    expect(enviarBotao).toBeEnabled()

    await userEvent.click(enviarBotao)
    expect(enviar).toHaveBeenCalledWith('nucleo.M03.D3', {
      codigo: '<main></main>',
      resultados: [
        { nome: 'Fica no meio', passou: true },
        { nome: 'Continua no meio', passou: true },
      ],
    })
  })

  it('editor: mudar o código depois dos testes pede para rodar de novo, e o código fica salvo', async () => {
    localStorage.clear()
    montar({
      ...comum,
      id: 'nucleo.M03.D3',
      tipo: 'editor_codigo',
      linguagem: 'html',
      pagina: null,
      codigo_inicial: '<main></main>',
      codigo_testes: '',
    })
    await userEvent.click(screen.getByRole('button', { name: /Rodar testes/ }))
    await screen.findByRole('list', { name: 'Resultado dos testes' })
    const campo = screen.getByRole('textbox', { name: /Seu código/ })
    await userEvent.type(campo, '{Tab}x')
    expect(campo).toHaveValue('<main></main>  x')
    expect(screen.queryByRole('list', { name: 'Resultado dos testes' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Enviar resposta' })).toBeDisabled()
    expect(localStorage.getItem('trilha:codigo:nucleo.M03.D3')).toBe('<main></main>  x')
  })
})
