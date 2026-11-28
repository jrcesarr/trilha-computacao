import type { ReactNode } from 'react'
import { AREAS, areaDoModulo, codigoDoModulo } from '../lib/areas'
import type { StatusModulo } from '../lib/progresso'

export function Barra({ valor, total, cor, rotulo }: { valor: number; total: number; cor?: string; rotulo: string }) {
  const pct = total ? Math.round((valor / total) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={valor}
      className="h-2.5 overflow-hidden rounded-full bg-white/10"
    >
      <i
        className="block h-full rounded-full transition-[width] duration-700 ease-saida"
        style={{ width: `${pct}%`, background: cor ?? 'var(--color-menta)' }}
      />
    </div>
  )
}

const ESTILO_STATUS: Record<StatusModulo, string> = {
  concluido: 'bg-menta/15 text-[#6ff3c8]',
  andamento: 'bg-front/20 text-[#b5d3ff]',
  liberado: 'bg-front/20 text-[#b5d3ff]',
  agendado: 'bg-dados/15 text-[#ffe0a3]',
  fechado: '',
}

export function ChipStatus({ status, children }: { status: StatusModulo; children: ReactNode }) {
  return <span className={`chip ${ESTILO_STATUS[status]}`}>{children}</span>
}

/** O quadradinho com o código do módulo, na cor da área. Cheio quando concluído. */
export function SeloModulo({ moduloId, concluido = false, tamanho = 52 }: { moduloId: string; concluido?: boolean; tamanho?: number }) {
  const cor = AREAS[areaDoModulo(moduloId)].cor
  return (
    <span
      className="grid flex-none place-items-center rounded-[14px] border-[1.5px] font-display text-base font-bold"
      style={{
        width: tamanho,
        height: tamanho,
        borderColor: cor,
        color: concluido ? 'var(--color-fundo)' : cor,
        background: concluido ? cor : `color-mix(in srgb, ${cor} 24%, transparent)`,
      }}
    >
      {codigoDoModulo(moduloId)}
    </span>
  )
}

export function Cabecalho({ titulo, sub, acima, children }: { titulo: string; sub?: ReactNode; acima?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {acima && <div className="mb-2 text-sm text-apagado">{acima}</div>}
        <h1 className="text-[clamp(28px,4vw,40px)] leading-[1.08] font-bold text-balance">{titulo}</h1>
        {sub && <p className="mt-2 text-suave">{sub}</p>}
      </div>
      {children}
    </header>
  )
}

export function Carregando() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Carregando</span>
      <div className="h-10 w-2/3 animate-pulse rounded-xl bg-white/10" />
      <div className="h-40 animate-pulse rounded-[18px] bg-white/10" />
    </div>
  )
}

export function Falha({ erro }: { erro: unknown }) {
  const msg = erro instanceof Error ? erro.message : 'Algo deu errado.'
  return (
    <div role="alert" className="cartao border-alerta/60 bg-cartao-2">
      <h2 className="text-lg font-bold">Não deu para carregar</h2>
      <p className="mt-1 text-suave">{msg}</p>
    </div>
  )
}
