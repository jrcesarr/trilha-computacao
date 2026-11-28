/**
 * Linhas de metrô ao fundo de todas as telas. Só decoração: escondida de leitores de tela.
 * Traços a 0°, 45° e 90°, como num mapa de metrô, nas cores das áreas.
 */
const LINHAS: { cor: string; d: string }[] = [
  { cor: '#FF8A65', d: 'M-40 120 H380 L520 260 H900 L1040 120 H1500' },
  { cor: '#5B9BF0', d: 'M-40 330 H220 L360 470 H760 L900 330 H1180 L1320 470 H1500' },
  { cor: '#B48CFF', d: 'M260 -40 V180 L420 340 V640 L560 780 V1060' },
  { cor: '#FFC65C', d: 'M-40 720 H300 L440 580 H1000 L1140 720 H1500' },
  { cor: '#FF7EB6', d: 'M1120 -40 V240 L980 380 V700 L1120 840 V1060' },
  { cor: '#5B9BF0', d: 'M-40 900 H520 L660 760 H1500' },
  { cor: '#FF8A65', d: 'M760 -40 V90 L880 210 V520 L740 660 V1060' },
]

export function LinhasMetro() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-[0.17]">
      <svg viewBox="0 0 1440 1000" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        {LINHAS.map((l, i) => (
          <path
            key={i}
            d={l.d}
            fill="none"
            stroke={l.cor}
            strokeWidth={10}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  )
}
