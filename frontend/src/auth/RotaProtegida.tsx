import { Navigate, Outlet, useLocation } from 'react-router'
import { useSessao } from './contexto'

export function RotaProtegida() {
  const { sessao, carregando } = useSessao()
  const local = useLocation()
  if (carregando) return null
  if (!sessao) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />
  return <Outlet />
}
