import { useState } from 'react'

// Um hook parecido: liga e desliga.
export function useAlternar(inicial = false) {
  const [ligado, setLigado] = useState(inicial)
  const alternar = () => setLigado((l) => !l)
  const desligar = () => setLigado(false)
  return { ligado, alternar, desligar }
}
