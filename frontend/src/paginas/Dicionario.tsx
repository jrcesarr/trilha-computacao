import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Cabecalho, Carregando, Falha } from '../componentes/pecas'
import { api } from '../lib/api'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import { filtrarTermos } from '../lib/busca'

export function Dicionario() {
  const termos = useQuery({ queryKey: ['dicionario'], queryFn: api.dicionario })
  const [busca, setBusca] = useState('')
  if (termos.isPending) return <Carregando />
  if (termos.isError) return <Falha erro={termos.error} />
  const lista = filtrarTermos(termos.data, busca)

  return (
    <>
      <Cabecalho titulo="Dicionário" sub="Os termos da trilha, em uma frase e uma analogia." />
      <label className="mb-5 flex max-w-md items-center gap-2 rounded-xl border border-linha-2 bg-lateral px-3">
        <Search aria-hidden className="size-4 text-apagado" />
        <span className="sr-only">Buscar termo</span>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar termo"
          className="min-h-11 flex-1 bg-transparent outline-none placeholder:text-apagado"
        />
      </label>
      {lista.length === 0 && <p className="text-suave">Nenhum termo com “{busca}”.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {lista.map((t) => {
          const area = AREAS[areaDoModulo(t.modulo)]
          return (
            <li key={t.id} id={t.id} className="cartao">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold">{t.termo}</h2>
                <span className="chip font-mono" style={{ color: area.cor }}>
                  {codigoDoModulo(t.modulo)}
                </span>
              </div>
              <p className="mt-2">{t.frase}</p>
              <p className="mt-2 text-suave">{t.analogia}</p>
              {t.confunde_com.length > 0 && (
                <dl className="mt-3 grid gap-1.5 border-t border-linha pt-3 text-sm">
                  {t.confunde_com.map((c) => (
                    <div key={c.termo}>
                      <dt className="inline font-semibold">Não confunda com {c.termo}: </dt>
                      <dd className="inline text-suave">{c.diferenca}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
