/**
 * O avião da ITA Jr, redesenhado em vetor a partir do logo, nas cores da trilha:
 * o azul do front no corpo e o roxo do back na metade de cima.
 */
export function AviaoItaJr({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" aria-hidden className={className}>
      <path d="M393,29 398,29 397,41 376,74 340,113 299,144 295,155 296,174 275,189 269,185 266,191 266,216 272,241 287,279 318,336 318,343 315,347 280,368 271,371 142,265 131,273 120,277 113,277 106,270 93,275 85,270 62,246 62,241 69,233 64,226 64,221 81,203 0,101 0,94 27,71 34,67 43,69 82,89 136,109 162,115 191,116 191,109 209,96 220,98 247,96 287,69 310,57 360,37Z" fill="var(--color-front)" />
      <path d="M394,29 398,29 395,33 329,65 232,126 141,196 73,257 62,246 62,241 69,233 64,226 64,222 67,216 81,203 33,143 2,104 0,94 34,67 43,69 84,90 132,108 167,116 191,116 191,109 209,96 220,98 248,96 289,68 308,58 352,40Z" fill="var(--color-back)" />
    </svg>
  )
}
