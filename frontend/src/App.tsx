import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { ProvedorSessao } from './auth/sessao'
import { RotaProtegida } from './auth/RotaProtegida'
import { Layout } from './componentes/Layout'
import { LinhasMetro } from './componentes/LinhasMetro'
import { ErroApi } from './lib/api'
import { Dicionario } from './paginas/Dicionario'
import { Entrar } from './paginas/Entrar'
import { Inicio } from './paginas/Inicio'
import { Modulo } from './paginas/Modulo'
import { PainelTL } from './paginas/PainelTL'
import { Perfil } from './paginas/Perfil'
import { Progresso } from './paginas/Progresso'
import { Trilhas } from './paginas/Trilhas'

const cliente = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Erro 4xx não melhora tentando de novo.
      retry: (falhas, erro) => !(erro instanceof ErroApi && erro.status < 500) && falhas < 2,
    },
  },
})

const roteador = createBrowserRouter([
  { path: '/entrar', element: <Entrar /> },
  {
    element: <RotaProtegida />,
    children: [{ element: <Layout />, children: [
          { index: true, element: <Inicio /> },
          { path: 'trilhas', element: <Trilhas /> },
          { path: 'modulos/:id', element: <Modulo /> },
          { path: 'progresso', element: <Progresso /> },
          { path: 'dicionario', element: <Dicionario /> },
          { path: 'perfil', element: <Perfil /> },
          { path: 'tl', element: <PainelTL /> },
        ], }],
  },
])

export default function App() {
  return (
    <QueryClientProvider client={cliente}>
      <ProvedorSessao>
        <LinhasMetro />
        <RouterProvider router={roteador} />
      </ProvedorSessao>
    </QueryClientProvider>
  )
}
