import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'

/** Renderiza com TanStack Query (sem repetir) e um roteador em memória. */
export function renderizar(ui: ReactNode, { rota = '/', caminho = '*' }: { rota?: string; caminho?: string } = {}) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path={caminho} element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
