import './posit.css'

// El personaje de Trazenda: una nota adhesiva. Los movimientos están en posit.css.
const TINTA = '#1c2b22'
const CONFETI = [[34, 40, '#2f6b48'], [70, 6, '#c8733a'], [104, -14, '#e9b949'], [142, -10, '#3b6fd8'], [176, 10, '#2f6b48'], [208, 44, '#c8733a'], [22, 84, '#3b6fd8'], [220, 88, '#e9b949']]

function Brazo({ x, lado, children }) {
  return (
    <g transform={`translate(${x} 112)`}>
      <g className={`posit-h${lado}`}>
        <path d="M0 0v24" />
        <g transform="translate(0 24)">
          <g className={`posit-c${lado}`}>
            <path d="M0 0v24" />
            <g transform="translate(0 24)">
              {children}
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

function Pierna({ x, lado }) {
  return (
    <g transform={`translate(${x} 148)`}>
      <g className={`posit-m${lado}`}>
        <path d="M0 0v28" />
        <g transform="translate(0 28)">
          <g className={`posit-r${lado}`}><path d="M0 0v27h11" /></g>
        </g>
      </g>
    </g>
  )
}

/** Pantalla de carga: Pósit andando */
export function PositCargando() {
  return (
    <div role="status" className="posit-espera flex flex-col items-center gap-3 text-base-content">
      <Posit gesto="anda" className="w-28" />
      <span className="text-sm text-base-content/60">Cargando…</span>
    </div>
  )
}

/** gesto: 'saluda' | 'nomira' | 'anda' | 'sentado' | 'busca' | 'celebra'. Es decorativo: el texto va siempre aparte. */
export default function Posit({ gesto = 'saluda', suelo = true, className = 'w-32' }) {
  const contento = gesto === 'celebra'
  return (
    <svg viewBox="0 0 240 212" aria-hidden="true" className={`posit posit--${gesto} ${className}`} fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
      {suelo && <path className="posit-suelo" d={gesto === 'sentado' ? 'M24 154h192' : 'M50 205h140'} strokeWidth="2.5" opacity=".25" />}
      {contento && CONFETI.map(([x, y, color], i) => (
        <rect key={i} className="posit-confeti" x="-4" y="-4" width="8" height={i % 2 ? 8 : 12} rx="1.5" fill={color} stroke="none" opacity="0" style={{ '--x': `${x}px`, '--y': `${y}px` }} />
      ))}
      <g className="posit-figura">
        <Pierna x={103} lado="i" />
        <Pierna x={135} lado="d" />
        <g className="posit-respira">
          <g className="posit-torso">
            <g transform="translate(120 104)" stroke="none">
              <path d="M-47-46 46-48 49 20C35 26 27 34 22 49-2 45-26 47-49 50z" fill="#e9b949" />
              <path d="m-47-46 93-2 .6 13-93.8 2z" fill="#d6a332" />
              <path className="posit-esquina" d="M49 20C35 26 27 34 22 49 24 40 22 33 17 28 28 27 39 25 49 20z" fill="#f8e3a6" />
              <g className="posit-mirada">
                {contento ? (
                  <path d="M-22-6q5-7 10 0M0-6q5-7 10 0" stroke={TINTA} strokeWidth="4.5" />
                ) : gesto === 'nomira' ? (
                  <path d="M-22-9q5 5 10 0M0-9q5 5 10 0" stroke={TINTA} strokeWidth="4.5" />
                ) : (
                  <g className="posit-ojos" fill={TINTA}>
                    <ellipse cx="-17" cy="-8" rx="3.8" ry="4.8" />
                    <ellipse cx="5" cy="-8" rx="3.8" ry="4.8" />
                  </g>
                )}
                {contento ? <path d="M-15 6q9 2 18-1-1 12-9 12t-9-11z" fill={TINTA} /> : <path d="M-13 8q8 7 15-1" stroke={TINTA} strokeWidth="4" />}
              </g>
            </g>
            <Brazo x={74} lado="i" />
            <Brazo x={165} lado="d">
              {gesto === 'busca' && (
                <g transform="rotate(8)">
                  <path d="M0 0v13" />
                  <circle cy="28" r="15" fill="#6b9bf2" fillOpacity=".25" strokeWidth="5" />
                </g>
              )}
            </Brazo>
          </g>
        </g>
      </g>
    </svg>
  )
}
