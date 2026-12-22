// Vistas del tablero en filas o cuadrícula (la de columnas está en Tablero.jsx)
import { useState } from 'react'
import Avatar from './Avatar'
import { PRIORIDADES, findOption } from '../constants'
import { columnaDe } from '../columnas'
import { clave } from '../hooks/useProyectos'
import { asignaturaDe } from '../asignaturas'
import { EtiquetaOrigen, MenuTarea, cerrarMenu, formatearFecha } from './Tarea'
import { IconoCalendario, IconoCheck, IconoComentario, IconoFlecha, IconoMas, IconoPrioridad } from './Iconos'

const aISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dentroDe = (dias) => {
  const d = new Date()
  return aISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias))
}
const vencida = (p) => p.estado !== 'hecho' && p.fecha < dentroDe(0)

/** Etiqueta del estado que al pulsarla deja cambiarlo */
function SelectorEstado({ p, columnas, onMover, alInicio }) {
  const col = columnaDe(columnas, p.estado)
  return (
    <div className={`dropdown max-w-full ${alInicio ? '' : 'dropdown-end'}`} onClick={(e) => e.stopPropagation()}>
      <div
        tabIndex={0}
        role="button"
        title="Cambiar estado"
        className={`inline-flex max-w-full items-center rounded-md border px-2 py-0.5 text-xs font-medium cursor-pointer ${col.etiqueta.className}`}
        style={col.etiqueta.style}
      >
        <span className="truncate">{col.label}</span>
      </div>
      <ul tabIndex={0} className="dropdown-content menu menu-sm bg-base-100 border border-base-300 rounded-box shadow-lg w-44 z-30 mt-1">
        {columnas.map((c) => (
          <li key={c.value}>
            <button className={c.value === p.estado ? 'menu-active' : ''} onClick={() => { cerrarMenu(); onMover(p.id, c.value) }}>
              <span className={`size-2 rounded-full ${c.punto.className}`} style={c.punto.style} />
              {c.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Fecha({ p }) {
  return (
    <span className={`flex items-center gap-1 whitespace-nowrap ${vencida(p) ? 'text-error font-medium' : ''}`} title={vencida(p) ? 'Vencida' : undefined}>
      <IconoCalendario className="size-3.5 shrink-0" />
      {formatearFecha(p.fecha)}
    </span>
  )
}

const Asignado = ({ p, fotoDe }) =>
  p.asignado ? (
    <span title={`Asignada a ${p.asignadoNombre}`} className="shrink-0">
      <Avatar nombre={p.asignadoNombre} foto={fotoDe(p.asignado)} className="size-5 text-[9px]" />
    </span>
  ) : null

/** Título como botón: el click sube a la fila, y así también se abre con el teclado */
const Titulo = ({ p, className = '' }) => (
  <button type="button" className={`text-left cursor-pointer ${p.estado === 'hecho' ? 'line-through text-base-content/50' : ''} ${className}`}>
    {p.titulo}
  </button>
)

/** Una tarea en una fila (vistas Lista y Fechas) */
function Fila({ p, columnas, fotoDe, conEstado, arrastrable, arrastrando, onPointerDown, onAbrir, onMover, onBorrar }) {
  return (
    <li
      onPointerDown={onPointerDown}
      onClick={() => onAbrir(p.id)}
      className={`group/card flex items-center gap-3 px-3 py-2.5 transition hover:bg-base-200/60 select-none [-webkit-touch-callout:none] ${
        arrastrable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } ${arrastrando ? 'opacity-40' : ''}`}
    >
      <span className="shrink-0" title={`Prioridad ${p.prioridad}`}><IconoPrioridad prioridad={p.prioridad} /></span>
      <span className="hidden @2xl:block w-14 shrink-0 text-xs text-base-content/50">{clave(p)}</span>
      <div className="flex-1 min-w-0 flex flex-col @2xl:flex-row @2xl:items-center gap-x-3 gap-y-1">
        <Titulo p={p} className="min-w-0 text-sm font-medium @2xl:truncate" />
        <div className="flex items-center gap-3 min-w-0 @2xl:ml-auto text-xs text-base-content/60">
          <span className="min-w-0 max-w-48 flex empty:hidden"><EtiquetaOrigen proyecto={p} className="" /></span>
          {p.comentarios?.length > 0 && (
            <span className="hidden @2xl:flex items-center gap-0.5 shrink-0" title="Comentarios">
              <IconoComentario className="size-3.5" />
              {p.comentarios.length}
            </span>
          )}
          <Fecha p={p} />
        </div>
      </div>
      <Asignado p={p} fotoDe={fotoDe} />
      {conEstado && <div className="w-24 @2xl:w-32 shrink-0 text-right"><SelectorEstado p={p} columnas={columnas} onMover={onMover} /></div>}
      <MenuTarea p={p} columnas={columnas} onMover={onMover} onAbrir={onAbrir} onBorrar={onBorrar} />
    </li>
  )
}

/** Grupo plegable de filas */
function Grupo({ titulo, total, punto, alerta, plegado, onPlegar, sobre, accion, children, ...resto }) {
  return (
    <section {...resto} className={`rounded-xl border bg-base-100 transition ${sobre ? 'border-primary ring-1 ring-primary' : 'border-base-300'}`}>
      <div className="flex items-center gap-1 pr-2">
        <button type="button" onClick={onPlegar} aria-expanded={!plegado} className="flex flex-1 min-w-0 items-center gap-2 px-3 py-2.5 text-sm font-medium cursor-pointer">
          <IconoFlecha className={`size-3.5 shrink-0 text-base-content/50 transition-transform ${plegado ? '' : 'rotate-90'}`} />
          {punto && <span className={`size-2 shrink-0 rounded-full ${punto.className}`} style={punto.style} />}
          <span className={`truncate ${alerta ? 'text-error' : ''}`}>{titulo}</span>
          <span className="font-normal text-base-content/50">{total}</span>
        </button>
        {accion}
      </div>
      {!plegado && total > 0 && <ul className="divide-y divide-base-300 border-t border-base-300">{children}</ul>}
    </section>
  )
}

const usePlegados = () => {
  const [plegados, setPlegados] = useState([])
  return [plegados, (id) => setPlegados((ps) => (ps.includes(id) ? ps.filter((x) => x !== id) : [...ps, id]))]
}

/** Lista: filas agrupadas por estado. Se pueden arrastrar de un grupo a otro. */
export function VistaLista({ tareas, columnas, columnaSobre, arrastrando, onPulsar, onNuevo, ...props }) {
  const [plegados, plegar] = usePlegados()
  return (
    <div className="space-y-3">
      {columnas.map((col) => {
        const suyas = tareas.filter((p) => p.estado === col.value)
        return (
          <Grupo
            key={col.value}
            data-estado={col.value}
            titulo={col.label}
            punto={col.punto}
            total={suyas.length}
            sobre={arrastrando && arrastrando.estado !== col.value && columnaSobre === col.value}
            plegado={plegados.includes(col.value)}
            onPlegar={() => plegar(col.value)}
            accion={
              <button className="btn btn-ghost btn-xs btn-square" onClick={() => onNuevo(col.value)} title={`Crear en ${col.label}`} aria-label={`Crear en ${col.label}`}>
                <IconoMas className="size-4" />
              </button>
            }
          >
            {suyas.map((p) => (
              <Fila key={p.id} p={p} columnas={columnas} arrastrable arrastrando={arrastrando?.id === p.id} onPointerDown={(e) => onPulsar(e, p)} {...props} />
            ))}
          </Grupo>
        )
      })}
    </div>
  )
}

/** Fechas: lo vencido primero, después por cercanía, y lo hecho al final */
export function VistaFechas({ tareas, columnas, ...props }) {
  const [plegados, plegar] = usePlegados()
  const hoy = dentroDe(0)
  const manana = dentroDe(1)
  const semana = dentroDe(7)
  const pendiente = (p) => p.estado !== 'hecho'
  const grupos = [
    { id: 'vencidas', titulo: 'Vencidas', alerta: true, es: (p) => pendiente(p) && p.fecha < hoy },
    { id: 'hoy', titulo: 'Hoy', es: (p) => pendiente(p) && p.fecha === hoy },
    { id: 'manana', titulo: 'Mañana', es: (p) => pendiente(p) && p.fecha === manana },
    { id: 'semana', titulo: 'Próximos 7 días', es: (p) => pendiente(p) && p.fecha > manana && p.fecha <= semana },
    { id: 'despues', titulo: 'Más adelante', es: (p) => pendiente(p) && p.fecha > semana },
    { id: 'hechas', titulo: 'Hechas', es: (p) => !pendiente(p), recientes: true },
  ]
  return (
    <div className="space-y-3">
      {grupos.map((g) => {
        const suyas = tareas.filter(g.es).sort((a, b) => (g.recientes ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha)))
        if (!suyas.length) return null
        return (
          <Grupo key={g.id} titulo={g.titulo} alerta={g.alerta} total={suyas.length} plegado={plegados.includes(g.id)} onPlegar={() => plegar(g.id)}>
            {suyas.map((p) => <Fila key={p.id} p={p} columnas={columnas} conEstado {...props} />)}
          </Grupo>
        )
      })}
    </div>
  )
}

/** Tabla: todos los datos en filas. Título, prioridad y fecha se ordenan pulsando su cabecera. */
export function VistaTabla({ tareas, columnas, fotoDe, orden, onOrden, onAbrir, onMover, onBorrar }) {
  const cabecera = (valor, texto) => (
    <button type="button" className={`inline-flex items-center gap-1 cursor-pointer hover:text-base-content ${orden === valor ? 'text-base-content font-semibold' : ''}`} onClick={() => onOrden(valor)} title={`Ordenar por ${texto.toLowerCase()}`}>
      {texto}
      {orden === valor && <IconoFlecha className="size-3 rotate-90" />}
    </button>
  )
  const ordenada = (valor) => (orden === valor ? 'ascending' : undefined)
  const th = 'px-3 py-2.5 font-medium'
  const ancha = 'hidden @4xl:table-cell'
  return (
    <div className="rounded-xl border border-base-300 bg-base-100">
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="text-left text-xs text-base-content/60 border-b border-base-300">
            <th className={`${th} w-20 ${ancha}`}>Clave</th>
            <th className={th} aria-sort={ordenada('titulo')}>{cabecera('titulo', 'Título')}</th>
            <th className={`${th} w-44 ${ancha}`}>Asignatura</th>
            <th className={`${th} w-28 @2xl:w-36`}>Estado</th>
            <th className={`${th} w-28 ${ancha}`} aria-sort={ordenada('prioridad')}>{cabecera('prioridad', 'Prioridad')}</th>
            <th className={`${th} w-36 hidden @2xl:table-cell`} aria-sort={ordenada('fecha')}>{cabecera('fecha', 'Fecha')}</th>
            <th className="w-20 @2xl:w-24"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-base-300">
          {tareas.map((p) => (
            <tr key={p.id} onClick={() => onAbrir(p.id)} className="group/card cursor-pointer hover:bg-base-200/60 transition">
              <td className={`px-3 py-2 text-xs text-base-content/50 ${ancha}`}>{clave(p)}</td>
              <td className="px-3 py-2">
                <Titulo p={p} className="block w-full break-words @2xl:truncate font-medium" />
                <span className="@2xl:hidden mt-0.5 block text-xs text-base-content/60"><Fecha p={p} /></span>
              </td>
              <td className={`px-3 py-2 ${ancha}`}>{asignaturaDe(p) || p.origen ? <EtiquetaOrigen proyecto={p} className="" /> : <span className="text-base-content/30">—</span>}</td>
              <td className="px-3 py-2"><SelectorEstado p={p} columnas={columnas} onMover={onMover} /></td>
              <td className={`px-3 py-2 ${ancha}`}>
                <span className="flex items-center gap-1.5 text-xs">
                  <IconoPrioridad prioridad={p.prioridad} />
                  {findOption(PRIORIDADES, p.prioridad).label}
                </span>
              </td>
              <td className="px-3 py-2 text-xs text-base-content/60 hidden @2xl:table-cell"><Fecha p={p} /></td>
              <td className="px-2 py-2">
                <span className="flex items-center justify-end gap-2">
                  <Asignado p={p} fotoDe={fotoDe} />
                  <MenuTarea p={p} columnas={columnas} onMover={onMover} onAbrir={onAbrir} onBorrar={onBorrar} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Tarjetas: cuadrícula con el color de su estado arriba */
export function VistaTarjetas({ tareas, columnas, fotoDe, onAbrir, onMover, onBorrar }) {
  return (
    <div className="grid gap-3 grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4">
      {tareas.map((p) => {
        const { punto } = columnaDe(columnas, p.estado)
        return (
          <article
            key={p.id}
            onClick={() => onAbrir(p.id)}
            className="group/card flex flex-col rounded-xl border border-base-300 bg-base-100 cursor-pointer transition hover:border-base-content/20 hover:shadow-md"
          >
            <span className={`h-1.5 rounded-t-[11px] ${punto.className}`} style={punto.style} />
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start gap-2">
                <Titulo p={p} className="flex-1 min-w-0 break-words text-sm font-semibold leading-5" />
                <MenuTarea p={p} columnas={columnas} onMover={onMover} onAbrir={onAbrir} onBorrar={onBorrar} />
              </div>
              <EtiquetaOrigen proyecto={p} className="mt-2 self-start" />
              <div className="mt-auto pt-4 flex items-center gap-2 text-xs text-base-content/60">
                <Fecha p={p} />
                {p.estado === 'hecho' && <IconoCheck className="size-4 text-success" />}
                <span className="ml-auto" title={`Prioridad ${p.prioridad}`}><IconoPrioridad prioridad={p.prioridad} /></span>
                <Asignado p={p} fotoDe={fotoDe} />
              </div>
              <div className="mt-3"><SelectorEstado p={p} columnas={columnas} onMover={onMover} alInicio /></div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
