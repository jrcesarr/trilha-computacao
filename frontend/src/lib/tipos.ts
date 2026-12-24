/** Tipos das respostas da API (backend/app/rotas). */

export type Papel = 'bixo' | 'monitor' | 'gerente' | 'diretor' | 'tl'
export type SituacaoModulo = 'liberado' | 'agendado' | 'fechado'
export type EstadoDesafio = 'concluido' | 'disponivel' | 'bloqueado'

export interface Perfil {
  id: string
  nome: string
  github: string
  papel: Papel
  criado_em: string
}

/** Um dia de atividade (data em AAAA-MM-DD, no horário de Brasília). */
export interface DiaAtividade {
  data: string
  tentativas: number
  concluidos: number
}

export interface Atividade {
  hoje: string
  /** Seis semanas, de segunda a domingo; a última é a de hoje. */
  dias: DiaAtividade[]
  concluidos: number
  /** Tentativas até acertar, por desafio concluído. */
  media_tentativas: number | null
  dicas_abertas: number
  dias_seguidos: number
  melhor_sequencia: number
}

export interface ModuloResumo {
  id: string
  titulo: string
  ordem: number
  semana: string
  duracao_min: number
  situacao: SituacaoModulo
  liberado_em: string | null
  obrigatorios: number
  obrigatorios_concluidos: number
  concluido: boolean
}

export interface Trilha {
  id: string
  nome: string
  descricao: string
  modulos: ModuloResumo[]
}

export interface Alternativa {
  id: string
  texto: string
}

export interface Alternativas {
  multiplas: boolean
  alternativas: Alternativa[]
}

interface DesafioComum {
  id: string
  titulo: string | null
  obrigatorio: boolean
  dificuldade: 'facil' | 'media' | 'dificil'
  depende_de: string[]
  enunciado: string
  tem_dica: boolean
  suportado: boolean
  explicacao_pos?: string | null
}

export type Desafio =
  | (DesafioComum & { tipo: 'multipla_escolha' } & Alternativas)
  | (DesafioComum & { tipo: 'critique_resposta'; pergunta: string; resposta_ia: string; analise: Alternativas })
  | (DesafioComum & { tipo: 'ordenar'; blocos: { id: string; texto: string }[] })
  | (DesafioComum & { tipo: 'associar'; esquerda: string[]; direita: string[]; direita_repete: boolean })
  | (DesafioComum & { tipo: 'encontre_problema'; codigo: string; linguagem: string; motivo: Alternativas | null })
  | (DesafioComum & { tipo: 'numerica' })
  | (DesafioComum & {
      tipo: 'repositorio'
      repositorio_modelo: string
      verificacoes: Verificacao[]
      /** Com ci_verde: o job do CI deste desafio, ou os jobs que precisam existir e passar. */
      job_do_ci?: string | string[] | null
    })
  | (DesafioComum & {
      tipo: 'editor_codigo'
      linguagem: 'html' | 'js' | 'ts' | 'python' | 'sql' | 'texto'
      codigo_inicial: string
      codigo_testes: string
      /** Em js e ts: a página fixa onde o código roda. */
      pagina: string | null
    })
  | (DesafioComum & {
      tipo: 'codigo_verificacao'
      /** Markdown com o passo a passo. {api} e {github} são trocados na tela. */
      como_obter: string
      /** Quantos códigos o exercício esconde (1 na maioria) e quantos bastam. */
      quantos_codigos: number
      minimo_codigos: number
    })
  | (DesafioComum & { tipo: 'simulador_terminal'; cenario: PassoTerminal[] })

/** Um passo do terminal simulado. As regex são do conteúdo e rodam aqui e no servidor. */
export interface PassoTerminal {
  objetivo: string
  prompt: string
  aceita: string[]
  saida: string
  erro_comum: { padrao: string; mensagem: string }[]
}

export type TipoDesafio = Desafio['tipo']

export type Verificacao =
  | 'pr_aberto'
  | 'nao_da_main'
  | 'descricao_preenchida'
  | 'ci_verde'
  | 'protecao_main'
  | 'main_exige_review'
  | 'main_exige_ci'
  | 'main_sem_force_push'
  | 'aprovado_por_monitor'

export interface DesafioNoMapa {
  estado: EstadoDesafio
  tentativas: number
  desafio: Desafio
}

export interface Termo {
  id: string
  termo: string
  frase: string
  analogia: string
  confunde_com: { termo: string; diferenca: string }[]
  modulo: string
}

export interface Modulo {
  id: string
  trilha_id: string
  titulo: string
  ordem: number
  semana: string
  duracao_min: number
  texto: string
  liberado: boolean
  concluido: boolean
  termos: Termo[]
  desafios: DesafioNoMapa[]
}

export interface Dica {
  texto: string
  arquivo: { nome: string; conteudo: string } | null
}

export interface TentativaResultado {
  correta: boolean
  partes: Record<string, boolean>
  explicacao_pos: string | null
  estados: Record<string, EstadoDesafio>
  modulo_concluido: boolean
}

// ---------- Painel do TL ----------

export interface EstatisticaDesafio {
  id: string
  titulo: string | null
  obrigatorio: boolean
  tentaram: number
  concluiram: number
  media_tentativas: number
  usaram_dica: number
}

export interface ModuloTL {
  id: string
  titulo: string
  situacao: SituacaoModulo
  liberado_em: string | null
  concluiram: number
  desafios: EstatisticaDesafio[]
}

export interface Turma {
  bixos: number
  monitores: number
}
