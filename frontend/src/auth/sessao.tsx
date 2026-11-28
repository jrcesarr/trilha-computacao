import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { ContextoSessao, type ValorSessao } from './contexto'

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => setSessao(nova))
    return () => data.subscription.unsubscribe()
  }, [])

  const valor = useMemo<ValorSessao>(
    () => ({
      sessao,
      carregando,
      entrar: async () => {
        await supabase.auth.signInWithOAuth({
          provider: 'github',
          options: { redirectTo: window.location.origin },
        })
      },
      sair: async () => {
        await supabase.auth.signOut()
      },
    }),
    [sessao, carregando],
  )

  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>
}
