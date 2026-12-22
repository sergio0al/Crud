import { useEffect, useMemo, useRef, useState } from 'react'
import { columnaDe } from '../columnas'
import { asignaturaDe, colorAsignatura } from '../asignaturas'
import { integracionDe } from '../integraciones'
import { clave } from '../hooks/useProyectos'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { IconoFlecha, IconoMas, IconoPrioridad, IconoReloj, IconoTablero } from './Iconos'
import { IconoTabla } from './TablasCompartidas'

const FILTROS = [
  { value: 'todas', label: 'Todas', incluye: () => true },
  { value: 'personal', label: 'Personal', incluye: (p) => p.tablero_id === null },
  { value: 'compartidas', label: 'Compartidas', incluye: (p) => p.tablero_id !== null },
]
const VISTAS = [
  { value: 'mes', label: 'Mes' },
  { value: 'semana', label: 'Semana' },
]
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 }
const MAX_POR_DIA = 3 // en la vista de mes; las demás se ven al pulsar el día

// ---------- Fechas: siempre locales (no UTC) y en formato AAAA-MM-DD, como se guardan en las tareas ----------
const aISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const deISO = (iso) => new Date(iso + 'T00:00:00')
const sumarDias = (iso, n) => {
  const d = deISO(iso)
  return aISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n))
}
const lunesDe = (iso) => sumarDias(iso, -((deISO(iso).getDay() + 6) % 7))
const primeraMayuscula = (s) => s[0].toUpperCase() + s.slice(1)
const fechaLarga = (iso) => primeraMayuscula(deISO(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))
const fechaCorta = (iso) => deISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
const formatoSemana = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

/** Semanas completas, de lunes a domingo, que cubren el mes de esa fecha */
function diasDelMes(iso) {
  const d = deISO(iso)
  const ultimo = aISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))
  const dias = []
  for (let dia = lunesDe(`${iso.slice(0, 7)}-01`); dia <= ultimo || dias.length % 7; dia = sumarDias(dia, 1)) dias.push(dia)
  return dias
}

const cerrarMenu = () => document.activeElement?.blur()

/**
 * Todas las tareas (tablero personal y tablas compartidas) por fecha, por mes o por semana.
 * El diseño depende del hueco disponible (no de la pantalla): si es estrecho, puntos y lista del día.
 */
export default function Calendario({ proyectos, tableros, columnasDeTabla, onAbrir, onNueva, onCambiarFecha }) {
  const hoy = aISO(new Date())
  const [filtroGuardado, setFiltro] = useLocalStorage('filtro_calendario', 'todas')
  const [vistaGuardada, setVista] = useLocalStorage('vista_calendario', 'mes')
  const [ocultarHechas, setOcultarHechas] = useLocalStorage('calendario_ocultar_hechas', false)
  const filtro = FILTROS.find((f) => f.value === filtroGuardado) ?? FILTROS[0]
  const vista = vistaGuardada === 'semana' ? 'semana' : 'mes'
  const [elegido, setElegido] = useState(hoy) // el mes o la semana que se ve es la de este día

  const dias = useMemo(
    () => (vista === 'mes' ? diasDelMes(elegido) : Array.from({ length: 7 }, (_, i) => sumarDias(lunesDe(elegido), i))),
    [vista, elegido],
  )
  const posibles = useMemo(() => (ocultarHechas ? proyectos.filter((p) => p.estado !== 'hecho') : proyectos), [proyectos, ocultarHechas])
  const porDia = useMemo(() => {
    const mapa = new Map()
    for (const p of posibles.filter(filtro.incluye)) {
      if (!mapa.has(p.fecha)) mapa.set(p.fecha, [])
      mapa.get(p.fecha).push(p)
    }
    // Primero lo pendiente y, dentro, lo más prioritario
    for (const lista of mapa.values())
      lista.sort(
        (a, b) =>
          (a.estado === 'hecho') - (b.estado === 'hecho') ||
          ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad] ||
          a.titulo.localeCompare(b.titulo, 'es'),
      )
    return mapa
  }, [posibles, filtro])
  const tareasDe = (iso) => porDia.get(iso) ?? []

  const mover = (salto) => {
    if (vista === 'semana') return setElegido(sumarDias(elegido, salto * 7))
    const d = deISO(elegido)
    const primero = aISO(new Date(d.getFullYear(), d.getMonth() + salto, 1))
    setElegido(hoy.startsWith(primero.slice(0, 7)) ? hoy : primero)
  }
  const titulo =
    vista === 'mes'
      ? primeraMayuscula(deISO(elegido).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))
      : formatoSemana.formatRange(deISO(dias[0]), deISO(dias[6]))

  // Todo lo que hace falta para pintar una tarea
  const info = (p) => {
    const tabla = tableros.find((t) => t.id === p.tablero_id)
    return {
      columna: columnaDe(columnasDeTabla(p.tablero_id), p.estado),
      tabla: p.tablero_id === null ? null : { nombre: tabla?.nombre ?? 'Tabla compartida', foto: tabla?.foto },
      vencida: p.estado !== 'hecho' && p.fecha < hoy,
      hecha: p.estado === 'hecho',
    }
  }

  // ---------- Arrastrar una tarea a otro día (ratón) ----------
  // Con eventos de puntero, como en el tablero. Con el dedo la fecha se cambia abriendo la tarea.
  const [arrastre, setArrastre] = useState(null) // null | { id, titulo, x, y, sobre }
  const [movida, setMovida] = useState(null) // última tarea movida, para poder deshacerlo
  const ignorarClick = useRef(false)
  const limpiarArrastre = useRef(null)
  useEffect(() => () => limpiarArrastre.current?.(), [])
  useEffect(() => {
    if (!movida) return
    const t = setTimeout(() => setMovida(null), 7000)
    return () => clearTimeout(t)
  }, [movida])

  // Las tareas de Classroom y Moodle no se arrastran: la fecha la pone el profesor y se volvería a sincronizar
  const sePuedeMover = (p) => !integracionDe(p)

  const alPulsar = (e, p) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !sePuedeMover(p)) return
    const { clientX: x0, clientY: y0 } = e
    let activo = false
    const diaEn = (ev) => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-fecha]')?.dataset.fecha ?? null
    const alMover = (ev) => {
      if (!activo && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return
      activo = true
      setArrastre({ id: p.id, titulo: p.titulo, x: ev.clientX, y: ev.clientY, sobre: diaEn(ev) })
    }
    const terminar = () => {
      window.removeEventListener('pointermove', alMover)
      window.removeEventListener('pointerup', alSoltar)
      window.removeEventListener('pointercancel', terminar)
      window.removeEventListener('keydown', alTeclear)
      limpiarArrastre.current = null
      setArrastre(null)
    }
    const alSoltar = (ev) => {
      const destino = activo ? diaEn(ev) : null
      if (activo) {
        // Que soltar no abra la tarea (el click llega justo después)
        ignorarClick.current = true
        setTimeout(() => (ignorarClick.current = false), 0)
      }
      terminar()
      if (destino && destino !== p.fecha) {
        onCambiarFecha(p.id, destino)
        setMovida({ id: p.id, titulo: p.titulo, antes: p.fecha, ahora: destino })
      }
    }
    const alTeclear = (ev) => ev.key === 'Escape' && terminar()
    window.addEventListener('pointermove', alMover)
    window.addEventListener('pointerup', alSoltar)
    window.addEventListener('pointercancel', terminar)
    window.addEventListener('keydown', alTeclear)
    limpiarArrastre.current = terminar
  }

  const propsTarea = (p) => ({
    p,
    ...info(p),
    arrastrando: arrastre?.id === p.id,
    movible: sePuedeMover(p),
    onPointerDown: (e) => alPulsar(e, p),
    onClick: () => !ignorarClick.current && onAbrir(p.id),
  })
  const nueva = (iso, props) => <BotonNueva iso={iso} tableros={tableros} filtro={filtro.value} onNueva={onNueva} {...props} />
  const fondoDia = (iso, i, base) =>
    arrastre?.sobre === iso ? 'bg-primary/10 ring-2 ring-inset ring-primary' : i % 7 > 4 && base === 'bg-base-100' ? 'bg-base-200/50' : base

  const delDia = tareasDe(elegido)

  return (
    <div className="@container p-4 md:p-6">
      {/* Barra: periodo, vista y filtros */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {/* El título va entre las flechas y con ancho fijo, para que no se muevan al cambiar de mes */}
        <div className="flex items-center gap-1 w-full @2xl:w-auto @2xl:mr-auto">
          <button className="btn btn-sm mr-1 bg-base-100 border-base-300 font-normal" onClick={() => setElegido(hoy)}>Hoy</button>
          <button className="btn btn-sm btn-square btn-ghost" onClick={() => mover(-1)} aria-label={vista === 'mes' ? 'Mes anterior' : 'Semana anterior'}>
            <IconoFlecha className="size-4 rotate-180" />
          </button>
          <h2 className="flex-1 @2xl:flex-none @2xl:w-60 text-center whitespace-nowrap text-base @2xl:text-lg font-semibold" aria-live="polite">{titulo}</h2>
          <button className="btn btn-sm btn-square btn-ghost" onClick={() => mover(1)} aria-label={vista === 'mes' ? 'Mes siguiente' : 'Semana siguiente'}>
            <IconoFlecha className="size-4" />
          </button>
        </div>

        <Selector
          etiqueta="Qué tareas ver"
          opciones={FILTROS.map((f) => ({ ...f, total: posibles.filter(f.incluye).length }))}
          valor={filtro.value}
          onCambiar={setFiltro}
          className="w-full @md:w-auto"
        />
        <Selector etiqueta="Vista" opciones={VISTAS} valor={vista} onCambiar={setVista} className="flex-1 @md:flex-none" />
        <label className="flex items-center gap-2 px-1 text-sm cursor-pointer">
          <input type="checkbox" className="toggle toggle-xs toggle-primary" checked={!ocultarHechas} onChange={(e) => setOcultarHechas(!e.target.checked)} />
          Hechas
        </label>
      </div>

      {vista === 'mes' ? (
        <div className="grid gap-4 items-start @5xl:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="rounded-xl border border-base-300 bg-base-100">
            <div className="grid grid-cols-7">
              {DIAS.map((d) => (
                <div key={d} className="py-2 text-center text-xs font-medium text-base-content/60">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {dias.map((iso, i) => {
                const tareas = tareasDe(iso)
                const delMes = iso.slice(0, 7) === elegido.slice(0, 7)
                // Si solo sobra una, cabe en el sitio de "1 más"
                const visibles = tareas.length > MAX_POR_DIA + 1 ? tareas.slice(0, MAX_POR_DIA) : tareas
                return (
                  <div
                    key={iso}
                    data-fecha={iso}
                    className={`group/dia relative min-w-0 min-h-14 @2xl:min-h-32 p-1 border-t border-base-300 ${i % 7 ? 'border-l' : ''} ${
                      i === dias.length - 7 ? 'rounded-bl-xl' : i === dias.length - 1 ? 'rounded-br-xl' : ''
                    } ${fondoDia(iso, i, delMes ? 'bg-base-100' : 'bg-base-200')} ${
                      iso === elegido && !arrastre ? 'ring-2 ring-inset ring-primary/60' : ''
                    }`}
                  >
                    {/* El día entero se puede pulsar; las tareas van por encima */}
                    <button
                      className="absolute inset-0 cursor-pointer"
                      onClick={() => !ignorarClick.current && setElegido(iso)}
                      aria-pressed={iso === elegido}
                      aria-label={`${fechaLarga(iso)}, ${contar(tareas.length)}`}
                    />
                    <div className="relative pointer-events-none flex items-center justify-center @2xl:justify-between">
                      <NumeroDia iso={iso} hoy={hoy} apagado={!delMes} />
                      <span className="hidden @2xl:block pointer-events-auto opacity-0 group-hover/dia:opacity-100 focus-within:opacity-100">
                        {nueva(iso, { alFinal: i % 7 > 3 })}
                      </span>
                    </div>

                    {/* Estrecho: un punto por tarea */}
                    <div className="@2xl:hidden relative pointer-events-none mt-1 flex justify-center gap-0.5">
                      {tareas.slice(0, 4).map((p) => {
                        const { punto } = info(p).columna
                        return <span key={p.id} className={`size-1.5 rounded-full ${punto.className}`} style={punto.style} />
                      })}
                    </div>

                    <div className="hidden @2xl:block relative pointer-events-none mt-1 space-y-1">
                      {visibles.map((p) => <Tarea key={p.id} {...propsTarea(p)} />)}
                      {tareas.length > visibles.length && (
                        <p className="px-1 text-xs font-medium text-base-content/60">{tareas.length - visibles.length} más</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <section className="rounded-xl border border-base-300 bg-base-100 p-4 min-w-0 @5xl:sticky @5xl:top-4">
            <CabeceraDia iso={elegido} hoy={hoy} total={delDia.length}>{nueva(elegido, { alFinal: true, conTexto: true })}</CabeceraDia>
            <ListaDia tareas={delDia} info={info} onAbrir={onAbrir} />
          </section>
        </div>
      ) : (
        <>
          {/* Semana en siete columnas */}
          <div className="hidden @2xl:grid grid-cols-7 rounded-xl border border-base-300 bg-base-100">
            {dias.map((iso, i) => (
              <div
                key={iso}
                data-fecha={iso}
                className={`group/dia min-w-0 min-h-[26rem] p-1.5 ${i ? 'border-l border-base-300' : 'rounded-l-xl'} ${i === 6 ? 'rounded-r-xl' : ''} ${fondoDia(iso, i, 'bg-base-100')}`}
              >
                <div className="flex items-center gap-1 mb-2">
                  <NumeroDia iso={iso} hoy={hoy} />
                  <span className="flex-1 text-xs text-base-content/60">{DIAS[i]}</span>
                  <span className="opacity-0 group-hover/dia:opacity-100 focus-within:opacity-100">{nueva(iso, { alFinal: i > 3 })}</span>
                </div>
                <div className="space-y-1.5">
                  {tareasDe(iso).map((p) => <Tarea key={p.id} {...propsTarea(p)} completa />)}
                </div>
              </div>
            ))}
          </div>

          {/* Estrecho: los siete días uno debajo de otro */}
          <div className="@2xl:hidden rounded-xl border border-base-300 bg-base-100 divide-y divide-base-300">
            {dias.map((iso) => (
              <section key={iso} className="p-4">
                <CabeceraDia iso={iso} hoy={hoy} total={tareasDe(iso).length}>{nueva(iso, { alFinal: true })}</CabeceraDia>
                <ListaDia tareas={tareasDe(iso)} info={info} onAbrir={onAbrir} />
              </section>
            ))}
          </div>
        </>
      )}

      {arrastre && (
        <div
          className="fixed z-[1000] pointer-events-none max-w-56 truncate rounded-md border border-primary bg-base-100 px-2.5 py-1.5 text-xs font-medium shadow-lg"
          style={{ left: arrastre.x + 12, top: arrastre.y + 8 }}
        >
          {arrastre.titulo}
        </div>
      )}

      {movida && (
        <div className="toast toast-center bottom-20 md:bottom-4 z-[900]">
          <div role="status" className="alert flex bg-neutral text-neutral-content border-0 text-sm shadow-lg">
            <span className="truncate max-w-72">«{movida.titulo}» pasa al {fechaCorta(movida.ahora)}</span>
            <button
              className="btn btn-xs btn-ghost underline"
              onClick={() => {
                onCambiarFecha(movida.id, movida.antes)
                setMovida(null)
              }}
            >
              Deshacer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const contar = (n) => (n === 0 ? 'Sin tareas' : n === 1 ? '1 tarea' : `${n} tareas`)

function Selector({ etiqueta, opciones, valor, onCambiar, className = '' }) {
  return (
    <div role="group" aria-label={etiqueta} className={`flex rounded-lg border border-base-300 bg-base-200 p-0.5 ${className}`}>
      {opciones.map((o) => (
        <button
          key={o.value}
          aria-pressed={valor === o.value}
          onClick={() => onCambiar(o.value)}
          className={`flex-1 whitespace-nowrap rounded-md px-3 py-1 text-sm cursor-pointer transition ${
            valor === o.value ? 'bg-base-100 font-medium shadow-sm' : 'text-base-content/70 hover:text-base-content'
          }`}
        >
          {o.label}
          {o.total !== undefined && <span className="ml-1.5 text-xs text-base-content/50">{o.total}</span>}
        </button>
      ))}
    </div>
  )
}

function NumeroDia({ iso, hoy, apagado }) {
  return (
    <span
      className={`grid place-items-center size-6 rounded-full text-xs ${
        iso === hoy ? 'bg-primary text-primary-content font-semibold' : apagado ? 'text-base-content/40' : 'font-medium'
      }`}
    >
      {deISO(iso).getDate()}
    </span>
  )
}

/** Botón + de un día. Si hay tablas compartidas, pregunta en qué tablero se crea la tarea */
function BotonNueva({ iso, tableros, filtro, onNueva, alFinal, conTexto }) {
  const clase = `btn btn-xs ${conTexto ? 'bg-base-100 border-base-300 font-normal' : 'btn-square btn-ghost'}`
  const contenido = (
    <>
      <IconoMas className="size-3.5" />
      {conTexto && 'Añadir'}
    </>
  )
  const etiqueta = `Nueva tarea el ${fechaCorta(iso)}`
  const destinos = [
    ...(filtro === 'compartidas' && tableros.length ? [] : [{ id: null, nombre: 'Personal' }]),
    ...(filtro === 'personal' ? [] : tableros),
  ]
  if (destinos.length === 1)
    return <button className={clase} title={etiqueta} aria-label={etiqueta} onClick={() => onNueva(iso, destinos[0].id)}>{contenido}</button>
  return (
    <div className={`dropdown ${alFinal ? 'dropdown-end' : ''}`}>
      {/* div con tabIndex (no <button>) para que el menú también se abra en Safari de iPhone */}
      <div tabIndex={0} role="button" className={clase} title={etiqueta} aria-label={etiqueta}>{contenido}</div>
      <ul tabIndex={0} className="dropdown-content menu menu-sm flex-nowrap max-h-64 overflow-y-auto bg-base-100 border border-base-300 rounded-box shadow-lg w-52 z-30 mt-1">
        <li className="menu-title">Crear en</li>
        {destinos.map((t) => (
          <li key={t.id ?? 'personal'}>
            <button onClick={() => { cerrarMenu(); onNueva(iso, t.id) }}>
              {t.id === null ? <IconoTablero className="size-[18px]" /> : <IconoTabla nombre={t.nombre} foto={t.foto} />}
              <span className="truncate">{t.nombre}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Tarjeta de una tarea dentro del calendario. `completa`: título entero y más datos (vista de semana) */
function Tarea({ p, columna, tabla, vencida, hecha, arrastrando, movible, completa, onPointerDown, onClick }) {
  const asignatura = asignaturaDe(p)
  return (
    <button
      onPointerDown={onPointerDown}
      onClick={onClick}
      title={[p.titulo, columna.label, tabla?.nombre ?? 'Personal', vencida && 'Vencida', movible && 'Arrastra para cambiar la fecha'].filter(Boolean).join(' · ')}
      className={`pointer-events-auto select-none w-full flex gap-1.5 rounded-md border bg-base-100 p-1 text-left text-xs leading-4 transition hover:shadow-sm ${
        vencida ? 'border-error/40' : 'border-base-300 hover:border-base-content/25'
      } ${movible ? 'cursor-grab' : 'cursor-pointer'} ${arrastrando ? 'opacity-40 border-dashed' : ''}`}
    >
      <span className={`w-1 shrink-0 rounded-full ${columna.punto.className}`} style={columna.punto.style} />
      <span className="min-w-0 flex-1">
        <span className={`break-words ${completa ? 'block' : 'line-clamp-2'} ${hecha ? 'line-through text-base-content/50' : ''}`}>{p.titulo}</span>
        {completa && (
          <span className="mt-1 block space-y-0.5 text-[11px] text-base-content/60">
            <span className="block truncate">{columna.label}</span>
            {asignatura && (
              <span className="flex items-center gap-1">
                <span className="size-1.5 shrink-0 rounded-full" style={colorAsignatura(asignatura).punto} />
                <span className="truncate">{asignatura}</span>
              </span>
            )}
          </span>
        )}
      </span>
      {(vencida || tabla) && (
        <span className="flex flex-col items-center gap-1 shrink-0">
          {tabla && <IconoTabla nombre={tabla.nombre} foto={tabla.foto} className="size-4 text-[9px]" />}
          {vencida && <IconoReloj className="size-3.5 text-error" />}
        </span>
      )}
    </button>
  )
}

function CabeceraDia({ iso, hoy, total, children }) {
  return (
    <div className="flex items-start gap-2">
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold">
          {fechaLarga(iso)}
          {iso === hoy && <span className="ml-2 text-xs font-medium text-primary">Hoy</span>}
        </h3>
        <p className="text-xs text-base-content/60">{contar(total)}</p>
      </div>
      {children}
    </div>
  )
}

function ListaDia({ tareas, info, onAbrir }) {
  if (!tareas.length) return null
  return (
    <ul className="divide-y divide-base-300 -mx-2 mt-2">
      {tareas.map((p) => {
        const { columna, tabla, vencida, hecha } = info(p)
        return (
          <li key={p.id}>
            <button onClick={() => onAbrir(p.id)} className="w-full flex items-start gap-3 px-2 py-2.5 rounded-lg text-left cursor-pointer hover:bg-base-200/60 transition">
              <span className="shrink-0 mt-0.5"><IconoPrioridad prioridad={p.prioridad} /></span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm break-words ${hecha ? 'line-through text-base-content/60' : ''}`}>{p.titulo}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-content/60">
                  <span>{clave(p)}</span>
                  <span className="flex items-center gap-1">
                    <span className={`size-2 rounded-full ${columna.punto.className}`} style={columna.punto.style} />
                    {columna.label}
                  </span>
                  <span className="flex items-center gap-1 min-w-0">
                    {tabla && <IconoTabla nombre={tabla.nombre} foto={tabla.foto} className="size-3.5 text-[8px]" />}
                    <span className="truncate">{tabla?.nombre ?? 'Personal'}</span>
                  </span>
                  {vencida && <span className="text-error font-medium">Vencida</span>}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
