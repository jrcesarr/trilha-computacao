import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export interface ValorSessao {
  sessao: Session | null
  carregando: boolean
  entrar: () => Promise<void>
  sair: () => Promise<void>
}

export const ContextoSessao = createContext<ValorSessao | null>(null)

export function useSessao(): ValorSessao {
  const v = useContext(ContextoSessao)
  if (!v) throw new Error('useSessao precisa estar dentro de <ProvedorSessao>')
  return v
}
