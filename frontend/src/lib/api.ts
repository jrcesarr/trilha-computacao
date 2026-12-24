import { supabase } from './supabase'
import type { Atividade, Dica, Modulo, ModuloTL, Perfil, Termo, TentativaResultado, Trilha, Turma } from './tipos'

export class ErroApi extends Error {
  readonly status: number
  readonly detalhe: unknown

  constructor(status: number, detalhe: unknown) {
    super(typeof detalhe === 'string' ? detalhe : `erro ${status}`)
    this.status = status
    this.detalhe = detalhe
  }
}

type ObterToken = () => Promise<string | null>

/** Monta o cliente da API. Recebe de onde tirar o token para dar para testar sem o Supabase. */
export function criarApi(obterToken: ObterToken, base: string, buscar: typeof fetch = fetch) {
  async function pedir<T>(caminho: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const token = await obterToken()
    const headers: Record<string, string> = {}
    if (token) headers.Authorization = `Bearer ${token}`
    if (init.body !== undefined) headers['Content-Type'] = 'application/json'

    const r = await buscar(`${base}${caminho}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
    const corpo = r.headers.get('content-type')?.includes('application/json') ? await r.json() : null
    if (!r.ok) {
      const detalhe = corpo && typeof corpo === 'object' && 'detail' in corpo ? corpo.detail : corpo
      throw new ErroApi(r.status, detalhe)
    }
    return corpo as T
  }

  return {
    eu: () => pedir<Perfil>('/eu'),
    atividade: () => pedir<Atividade>('/eu/atividade'),
    trilhas: () => pedir<Trilha[]>('/trilhas'),
    modulo: (id: string) => pedir<Modulo>(`/modulos/${encodeURIComponent(id)}`),
    dicionario: () => pedir<Termo[]>('/dicionario'),
    /** Mostra a dica e registra que a pessoa abriu. */
    dica: (desafioId: string) =>
      pedir<Dica>(`/desafios/${encodeURIComponent(desafioId)}/dica`, { method: 'POST' }),
    tentar: (desafioId: string, resposta: unknown) =>
      pedir<TentativaResultado>(`/desafios/${encodeURIComponent(desafioId)}/tentativas`, {
        method: 'POST',
        body: { resposta },
      }),
    tl: {
      turma: () => pedir<Turma>('/tl/turma'),
      modulos: () => pedir<ModuloTL[]>('/tl/modulos'),
      /** `liberado_em`: `'agora'` ou passado libera, futuro agenda, `null` fecha. */
      definirLiberacao: (moduloId: string, liberado_em: string | null) =>
        pedir<ModuloTL>(`/tl/liberacoes/${encodeURIComponent(moduloId)}`, {
          method: 'PUT',
          body: { liberado_em },
        }),
    },
  }
}

export type Api = ReturnType<typeof criarApi>

/** Endereço da API. Também aparece nos comandos dos desafios (como o curl do M07). */
export const URL_API: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export const api = criarApi(
  async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
  URL_API,
)
