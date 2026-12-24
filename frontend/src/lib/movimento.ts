import { useSyncExternalStore } from 'react'

const CONSULTA = '(prefers-reduced-motion: reduce)'

function assinar(avisar: () => void) {
  const mq = window.matchMedia?.(CONSULTA)
  mq?.addEventListener('change', avisar)
  return () => mq?.removeEventListener('change', avisar)
}

/**
 * Se dá para animar. Falso quando a pessoa pediu menos movimento no sistema.
 * As animações SVG (o trem, o pulso) não obedecem ao CSS de movimento reduzido, então perguntam aqui.
 */
export function useMovimento(): boolean {
  return useSyncExternalStore(
    assinar,
    () => !window.matchMedia?.(CONSULTA).matches,
    () => true,
  )
}
