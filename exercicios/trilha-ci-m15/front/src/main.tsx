import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Mural } from './Mural'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Mural />
  </StrictMode>,
)
