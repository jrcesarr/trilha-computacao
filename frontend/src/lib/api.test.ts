import { describe, expect, it, vi } from 'vitest'
import { criarApi, ErroApi } from './api'

function resposta(status: number, corpo: unknown) {
  return new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } })
}

describe('criarApi', () => {
  it('manda o token e devolve o JSON', async () => {
    const buscar = vi.fn().mockResolvedValue(resposta(200, { id: 'u1' }))
    const api = criarApi(async () => 'tok', 'http://api', buscar)

    expect(await api.eu()).toEqual({ id: 'u1' })
    expect(buscar).toHaveBeenCalledWith('http://api/eu', {
      method: 'GET',
      headers: { Authorization: 'Bearer tok' },
      body: undefined,
    })
  })

  it('envia a tentativa como JSON', async () => {
    const buscar = vi.fn().mockResolvedValue(resposta(200, { correta: true }))
    const api = criarApi(async () => 'tok', 'http://api', buscar)

    await api.tentar('nucleo.M01.D1', { escolhidas: ['b'] })
    const [url, init] = buscar.mock.calls[0]
    expect(url).toBe('http://api/desafios/nucleo.M01.D1/tentativas')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ resposta: { escolhidas: ['b'] } })
  })

  it('transforma erro da API em ErroApi com o detail', async () => {
    const buscar = vi.fn().mockResolvedValue(resposta(409, { detail: { faltando: ['D1'] } }))
    const api = criarApi(async () => null, 'http://api', buscar)

    const erro = await api.tentar('x', {}).catch((e) => e)
    expect(erro).toBeInstanceOf(ErroApi)
    expect(erro.status).toBe(409)
    expect(erro.detalhe).toEqual({ faltando: ['D1'] })
  })
})
