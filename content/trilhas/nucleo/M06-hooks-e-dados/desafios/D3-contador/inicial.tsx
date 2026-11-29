import { useState } from 'react'

// Escreva o hook useContador(inicial). Ele devolve:
//   valor: o número atual, que começa em inicial
//   incrementar(): soma 1
//   zerar(): volta para 0

export function useContador(inicial: number) {
  return { valor: inicial, incrementar() {}, zerar() {} }
}
