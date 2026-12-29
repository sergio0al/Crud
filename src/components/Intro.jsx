import { useEffect, useId, useRef, useState } from 'react'
import logoUrl from '../assets/logo-intro.jpg'
import { SILUETA, TRAZOS } from './logoTrazos'
import './intro.css'

// Pantalla de carga con el logo: dibujar → rellenar → mantener → reiniciar (5600 ms).
// Se va cuando la app está lista y el logo ya se ha dibujado y rellenado entero.
const CICLO = 5600
const TRAZO = 2650
const FILL_INICIO = 3100
const FILL_DURA = 700
const FADE_INICIO = 5000
const FADE_DURA = 600
const SALIDA = 4200 // logo completo y un momento quieto antes de entrar en la app
const SALIDA_DURA = 500

const clamp = (v) => Math.min(1, Math.max(0, v))
const ease = (v) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(v))

export default function Intro({ listo, onFin }) {
  const uid = useId().replace(/:/g, '')
  const clipId = `intro-silueta-${uid}`
  const seccion = useRef(null)
  const logo = useRef(null)
  const relleno = useRef(null)
  const contorno = useRef(null)
  const listoRef = useRef(listo)
  const onFinRef = useRef(onFin)
  const ctrl = useRef(null) // { pausar, repetir, comprobar }
  const [pausado, setPausado] = useState(false)
  const [estatico, setEstatico] = useState(false) // movimiento reducido o sin imagen
  const [cargado, setCargado] = useState(false)
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    onFinRef.current = onFin
  }, [onFin])

  useEffect(() => {
    listoRef.current = listo
    ctrl.current?.comprobar()
  }, [listo])

  useEffect(() => {
    const trazos = [...contorno.current.querySelectorAll('path')].map((p) => {
      const largo = p.getTotalLength()
      p.style.strokeDasharray = `${largo}`
      p.style.strokeDashoffset = `${largo}`
      return { p, largo, retraso: Number(p.dataset.delay) || 0 }
    })

    const movimiento = matchMedia('(prefers-reduced-motion: reduce)')
    const estado = { listo: false, fallo: false, pausado: false, oculto: document.hidden, fuera: false, reducido: movimiento.matches, saliendo: false }
    let transcurrido = 0
    let ultimo = null
    let raf = 0
    let temporizador = 0

    function pintar(t) {
      for (const { p, largo, retraso } of trazos) p.style.strokeDashoffset = `${largo * (1 - ease((t - retraso) / TRAZO))}`
      const f = ease((t - FILL_INICIO) / FILL_DURA)
      relleno.current.style.opacity = `${f}`
      contorno.current.style.opacity = `${1 - f}`
      logo.current.style.opacity = `${t < FADE_INICIO ? 1 : 1 - ease((t - FADE_INICIO) / FADE_DURA)}`
    }

    function pintarCompleto() {
      for (const { p } of trazos) p.style.strokeDashoffset = '0'
      logo.current.style.opacity = '1'
      relleno.current.style.opacity = estado.fallo ? '0' : '1' // sin imagen: contorno completo y legible
      contorno.current.style.opacity = estado.fallo ? '1' : '0'
    }

    const esEstatico = () => estado.reducido || estado.fallo
    const activo = () => estado.listo && !esEstatico() && !estado.pausado && !estado.oculto && !estado.fuera

    // Salir cuando la app está lista y el logo ya se ve entero
    function comprobar() {
      if (estado.saliendo || !estado.listo || !listoRef.current) return
      if (!esEstatico() && transcurrido < SALIDA) return
      estado.saliendo = true
      setSaliendo(true)
      temporizador = setTimeout(() => onFinRef.current?.(), SALIDA_DURA)
    }

    function frame(ahora) {
      if (ultimo !== null) transcurrido += ahora - ultimo
      ultimo = ahora
      pintar(transcurrido % CICLO)
      comprobar()
      raf = requestAnimationFrame(frame)
    }

    function actualizar() {
      setEstatico(esEstatico())
      setCargado(estado.listo)
      setPausado(estado.pausado)
      if (estado.listo && esEstatico()) pintarCompleto()
      else if (!esEstatico()) pintar(transcurrido % CICLO)

      if (activo()) {
        if (!raf) {
          ultimo = null // no acumular el tiempo suspendido
          raf = requestAnimationFrame(frame)
        }
      } else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
        ultimo = null
      }
      comprobar()
    }

    ctrl.current = {
      pausar: () => { estado.pausado = !estado.pausado; actualizar() },
      repetir: () => { transcurrido = 0; estado.pausado = false; actualizar() },
      comprobar,
    }
    const alVisibilidad = () => { estado.oculto = document.hidden; actualizar() }
    const alMovimiento = (e) => { estado.reducido = e.matches; actualizar() }
    document.addEventListener('visibilitychange', alVisibilidad)
    movimiento.addEventListener('change', alMovimiento)
    const observador = new IntersectionObserver(([e]) => { estado.fuera = !e.isIntersecting; actualizar() })
    observador.observe(seccion.current)

    // Esperar a que la imagen original esté decodificada antes de empezar
    let desmontado = false
    const img = new Image()
    img.src = logoUrl
    img.decode().then(
      () => { if (!desmontado) { estado.listo = true; actualizar() } },
      () => { if (!desmontado) { estado.listo = true; estado.fallo = true; actualizar() } },
    )

    pintar(0)
    actualizar()

    return () => {
      desmontado = true
      ctrl.current = null
      if (raf) cancelAnimationFrame(raf)
      clearTimeout(temporizador)
      observador.disconnect()
      document.removeEventListener('visibilitychange', alVisibilidad)
      movimiento.removeEventListener('change', alMovimiento)
    }
  }, [])

  const sinControles = estatico || !cargado || saliendo

  return (
    <div ref={seccion} className={`intro${saliendo ? ' intro--saliendo' : ''}`} role="status" aria-label="Cargando Trazenda">
      <svg className="intro__svg" viewBox="0 0 896 1200" role="img" aria-label="Logo completo: dibujo de un chico de pelo rizado y ojos azules">
        <defs>
          <clipPath id={clipId}>
            <path d={SILUETA} />
          </clipPath>
        </defs>
        <g ref={logo}>
          <g ref={relleno} opacity="0">
            <image href={logoUrl} width="896" height="1200" clipPath={`url(#${clipId})`} />
          </g>
          <g ref={contorno} fill="none" stroke="#f5edde" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            {TRAZOS.map(({ retraso, d }) => (
              <path key={retraso} data-delay={retraso} d={d} />
            ))}
          </g>
        </g>
      </svg>
      <div className="intro__controles">
        <button
          type="button"
          className="intro__btn"
          onClick={() => ctrl.current?.pausar()}
          disabled={sinControles}
          aria-label={pausado ? 'Reproducir animación' : 'Pausar animación'}
          aria-pressed={pausado}
        >
          {pausado ? (
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /></svg>
          )}
        </button>
        <button type="button" className="intro__btn" onClick={() => ctrl.current?.repetir()} disabled={sinControles} aria-label="Repetir animación">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.46-3.54M13 2.5v3h-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
    </div>
  )
}
