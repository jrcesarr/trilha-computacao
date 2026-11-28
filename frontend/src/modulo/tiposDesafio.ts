import {
  ArrowDownUp,
  Bug,
  Code,
  GitPullRequest,
  Hash,
  KeyRound,
  Link2,
  ListChecks,
  MessageSquareWarning,
  SquareTerminal,
  type LucideIcon,
} from 'lucide-react'
import type { TipoDesafio } from '../lib/tipos'

export const TIPOS: Record<TipoDesafio, { nome: string; Icone: LucideIcon }> = {
  multipla_escolha: { nome: 'Múltipla escolha', Icone: ListChecks },
  ordenar: { nome: 'Ordenar', Icone: ArrowDownUp },
  associar: { nome: 'Associar', Icone: Link2 },
  encontre_problema: { nome: 'Encontre o problema', Icone: Bug },
  critique_resposta: { nome: 'Critique a resposta', Icone: MessageSquareWarning },
  numerica: { nome: 'Numérica', Icone: Hash },
  editor_codigo: { nome: 'Editor de código', Icone: Code },
  repositorio: { nome: 'Repositório', Icone: GitPullRequest },
  codigo_verificacao: { nome: 'Código de verificação', Icone: KeyRound },
  simulador_terminal: { nome: 'Terminal', Icone: SquareTerminal },
}
