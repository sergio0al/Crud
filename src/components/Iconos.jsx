const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const IconoBuscar = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
)

export const IconoFiltro = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M4 6h16M7 12h10M10 18h4" /></svg>
)

export const IconoColumnas = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="11" rx="1.5" /><rect x="17" y="4" width="4" height="7" rx="1.5" /></svg>
)

export const IconoOrden = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="m12 3 8 4-8 4-8-4 8-4Z" /><path d="m4 12 8 4 8-4M4 17l8 4 8-4" /></svg>
)

export const IconoTablero = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16M15 4v16" /></svg>
)

export const IconoLista = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" strokeWidth="3" /></svg>
)

export const IconoFilas = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9.5h18M3 14.75h18M9 9.5V20" /></svg>
)

export const IconoCuadricula = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></svg>
)

export const IconoMas = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>
)

export const IconoPuntos = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
)

export const IconoTarea = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="m8 12 3 3 5-6" /></svg>
)

export const IconoCheck = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="m5 12 5 5 9-10" /></svg>
)

export const IconoCalendario = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
)

// Prioridad: alta (dos flechas arriba, rojo), media (=, naranja), baja (flecha abajo, azul)
export const IconoPrioridad = ({ prioridad, ...p }) => {
  if (prioridad === 'alta')
    return (
      <svg viewBox="0 0 24 24" {...base} strokeWidth={2.4} className="size-4 text-error" {...p}>
        <path d="m6 13 6-5 6 5M6 19l6-5 6 5" />
      </svg>
    )
  if (prioridad === 'baja')
    return (
      <svg viewBox="0 0 24 24" {...base} strokeWidth={2.4} className="size-4 text-info" {...p}>
        <path d="m6 9 6 6 6-6" />
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" {...base} strokeWidth={2.4} className="size-4 text-warning" {...p}>
      <path d="M5 9h14M5 15h14" />
    </svg>
  )
}

export const IconoComentario = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z" /></svg>
)

// Destellos: novedades de la app
export const IconoNovedades = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="M10 3.5 11.6 8.4 16.5 10 11.6 11.6 10 16.5 8.4 11.6 3.5 10 8.4 8.4Z" /><path d="M18 14v6M15 17h6" /></svg>
)

export const IconoCasa = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" /></svg>
)

export const IconoSalir = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" /></svg>
)

export const IconoCarpeta = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" /></svg>
)

export const IconoReloj = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
)


export const IconoPorcentaje = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="M19 5 5 19" /><circle cx="7" cy="7" r="2" /><circle cx="17" cy="17" r="2" /></svg>
)

export const IconoGrafico = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
)

export const IconoCerrar = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
)

export const IconoFlecha = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)

// Logo de Trazenda: una T maciza (el mismo dibujo que public/favicon.svg). En oscuro se invierte
export const IconoLogo = (p) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <rect width="32" height="32" rx="8" fill="var(--color-base-content)" />
    <path d="M6 9a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v3.5h-2.5a4 4 0 0 0-4 4V26h-7v-9.5a4 4 0 0 0-4-4H6z" fill="var(--color-base-100)" />
  </svg>
)

// El nombre dibujado con la letra de la marca (Unbounded, licencia OFL), para no cargar la fuente entera
export const NombreMarca = (p) => (
  <svg viewBox="0.0 -31.0 223.7 31.8" role="img" aria-label="Trazenda" fill="currentColor" {...p}>
    <path d="M4.9-17.3L0.2-17.3L0.2-20.5L4.9-22.2L8.1-28.9L12.4-28.9L12.4-22.8L22.2-22.8L22.2-17.3L12.4-17.3L12.4-9.8Q12.4-7.2 13.4-6.2Q14.4-5.2 17.1-5.2L17.1-5.2Q18.8-5.2 20.1-5.5Q21.4-5.8 22.6-6.3L22.6-6.3L22.6-0.6Q21.4-0.2 19.5 0.2Q17.5 0.6 15.4 0.6L15.4 0.6Q11.8 0.6 9.5-0.5Q7.1-1.7 6.0-3.8Q4.9-5.9 4.9-8.7L4.9-8.7L4.9-17.3ZM25.6-15.2L24.2-22.8L31.7-22.8L33.0-14.6L33.0 0L25.6 0L25.6-15.2ZM43.9-23.1L43.9-23.1L43.9-16.7Q42.8-17.0 41.8-17.1Q40.7-17.2 39.8-17.2L39.8-17.2Q37.9-17.2 36.4-16.4Q34.8-15.6 33.9-14.0Q33.0-12.3 33.0-9.6L33.0-9.6L31.6-11.4Q31.8-13.9 32.5-16.0Q33.1-18.2 34.2-19.9Q35.4-21.5 37.0-22.5Q38.7-23.4 41.0-23.4L41.0-23.4Q41.7-23.4 42.5-23.4Q43.2-23.3 43.9-23.1ZM74.6 0L66.8 0L65.8-8.3L66.9-11.4L65.8-14.5L66.8-22.8L74.6-22.8L73.2-11.4L74.6 0ZM68.7-11.4L68.7-11.4Q68.1-7.8 66.4-5.1Q64.7-2.4 62.2-0.9Q59.6 0.6 56.4 0.6L56.4 0.6Q53.0 0.6 50.5-0.9Q48.0-2.4 46.5-5.1Q45.1-7.8 45.1-11.4L45.1-11.4Q45.1-15 46.5-17.7Q48.0-20.4 50.5-21.9Q53.0-23.4 56.4-23.4L56.4-23.4Q59.6-23.4 62.2-21.9Q64.7-20.4 66.4-17.8Q68.1-15.1 68.7-11.4ZM52.6-11.4L52.6-11.4Q52.6-9.6 53.4-8.1Q54.1-6.7 55.5-5.9Q56.8-5.1 58.6-5.1L58.6-5.1Q60.3-5.1 61.9-5.9Q63.5-6.7 64.7-8.1Q65.9-9.6 66.5-11.4L66.5-11.4Q65.9-13.2 64.7-14.7Q63.5-16.1 61.9-16.9Q60.3-17.7 58.6-17.7L58.6-17.7Q56.8-17.7 55.5-16.9Q54.1-16.1 53.4-14.7Q52.6-13.2 52.6-11.4ZM101.3 0L77.1 0L77.1-5.2L93.3-18.5L98.4-17.4L77.2-17.4L77.2-22.8L101.2-22.8L101.2-17.6L85.0-4.3L80.7-5.4L101.3-5.4L101.3 0ZM117.6 0.6L117.6 0.6Q113.5 0.6 110.3-0.9Q107.0-2.4 105.2-5.1Q103.4-7.8 103.4-11.5L103.4-11.5Q103.4-15.0 105.1-17.7Q106.9-20.4 110.0-21.9Q113.1-23.4 117-23.4L117-23.4Q121-23.4 123.9-21.7Q126.8-19.9 128.3-16.7Q129.9-13.5 129.9-9.2L129.9-9.2L109.3-9.2L109.3-13.9L125.8-13.9L123.1-12.2Q123-14.1 122.2-15.4Q121.4-16.7 120.2-17.4Q118.9-18.1 117.1-18.1L117.1-18.1Q115.2-18.1 113.8-17.3Q112.4-16.6 111.6-15.2Q110.8-13.8 110.8-12.0L110.8-12.0Q110.8-9.8 111.9-8.2Q112.9-6.6 114.8-5.7Q116.8-4.9 119.6-4.9L119.6-4.9Q122.1-4.9 124.7-5.6Q127.2-6.3 129.3-7.6L129.3-7.6L129.3-2.7Q127.0-1.1 124.0-0.2Q121 0.6 117.6 0.6ZM133.2-15.0L131.7-22.8L139.1-22.8L140.6-13.9L140.6 0L133.2 0L133.2-15.0ZM149.1-23.4L149.1-23.4Q152.4-23.4 154.7-22.1Q157.0-20.8 158.2-18.4Q159.4-16.0 159.4-12.7L159.4-12.7L159.4 0L152.0 0L152.0-11.6Q152.0-14.4 150.6-15.9Q149.2-17.4 146.6-17.4L146.6-17.4Q144.8-17.4 143.4-16.6Q142.1-15.8 141.3-14.4Q140.6-13.0 140.6-11L140.6-11L138.2-12.2Q138.7-15.9 140.2-18.4Q141.8-20.8 144.1-22.1Q146.4-23.4 149.1-23.4ZM191.6 0L184.0 0L183.0-8.6L184.3-11.3L183.0-14.8L184.8-30.8L192.6-30.8L190.3-12.0L191.6 0ZM185.7-11.4L185.7-11.4Q185.1-7.8 183.4-5.1Q181.7-2.4 179.2-0.9Q176.6 0.6 173.4 0.6L173.4 0.6Q170.0 0.6 167.5-0.9Q165.0-2.4 163.5-5.1Q162.1-7.8 162.1-11.4L162.1-11.4Q162.1-15 163.5-17.7Q165.0-20.4 167.5-21.9Q170.0-23.4 173.4-23.4L173.4-23.4Q176.6-23.4 179.2-21.9Q181.7-20.4 183.4-17.8Q185.1-15.1 185.7-11.4ZM169.6-11.4L169.6-11.4Q169.6-9.6 170.4-8.1Q171.1-6.7 172.5-5.9Q173.8-5.1 175.6-5.1L175.6-5.1Q177.3-5.1 178.9-5.9Q180.5-6.7 181.7-8.1Q182.9-9.6 183.5-11.4L183.5-11.4Q182.9-13.2 181.7-14.7Q180.5-16.1 178.9-16.9Q177.3-17.7 175.6-17.7L175.6-17.7Q173.8-17.7 172.5-16.9Q171.1-16.1 170.4-14.7Q169.6-13.2 169.6-11.4ZM223.5 0L215.8 0L214.8-8.3L215.8-11.4L214.8-14.5L215.8-22.8L223.5-22.8L222.1-11.4L223.5 0ZM217.6-11.4L217.6-11.4Q217.0-7.8 215.3-5.1Q213.6-2.4 211.1-0.9Q208.5 0.6 205.3 0.6L205.3 0.6Q202.0 0.6 199.4-0.9Q196.9-2.4 195.4-5.1Q194.0-7.8 194.0-11.4L194.0-11.4Q194.0-15 195.4-17.7Q196.9-20.4 199.4-21.9Q202.0-23.4 205.3-23.4L205.3-23.4Q208.5-23.4 211.1-21.9Q213.6-20.4 215.3-17.8Q217.0-15.1 217.6-11.4ZM201.5-11.4L201.5-11.4Q201.5-9.6 202.3-8.1Q203.0-6.7 204.4-5.9Q205.7-5.1 207.5-5.1L207.5-5.1Q209.2-5.1 210.8-5.9Q212.4-6.7 213.6-8.1Q214.8-9.6 215.4-11.4L215.4-11.4Q214.8-13.2 213.6-14.7Q212.4-16.1 210.8-16.9Q209.2-17.7 207.5-17.7L207.5-17.7Q205.7-17.7 204.4-16.9Q203.0-16.1 202.3-14.7Q201.5-13.2 201.5-11.4Z" />
  </svg>
)

export const IconoGithub = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" /></svg>
)

export const IconoMoodle = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6" /></svg>
)

export const IconoClassroom = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><rect x="3" y="4" width="18" height="13" rx="2" /><circle cx="12" cy="9.5" r="2" /><path d="M8.5 14.5a3.5 3.5 0 0 1 7 0M8 21h8M12 17v4" /></svg>
)

export const IconoEnlace = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
)

export const IconoAjustes = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
)

export const IconoUsuarios = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth={1.7} {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></svg>
)
