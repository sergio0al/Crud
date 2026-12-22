// Piezas de una tarea que comparten todas las vistas del tablero
import { integracionDe } from '../integraciones'
import { asignaturaDe, colorAsignatura } from '../asignaturas'
import { IconoPuntos } from './Iconos'

export const formatearFecha = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')

export const cerrarMenu = () => document.activeElement?.blur()

/** Contenido del menú ⋯ (va dentro de un .dropdown) */
export function BotonMenuTarea({ p, columnas, onMover, onAbrir, onBorrar }) {
  return (
    <>
      {/* div con tabIndex (no <button>) para que el menú también se abra en Safari de iPhone */}
      <div tabIndex={0} role="button" className="btn btn-xs btn-square btn-ghost bg-base-100" title="Acciones" aria-label="Acciones">
        <IconoPuntos className="size-4" />
      </div>
      <ul tabIndex={0} className="dropdown-content menu menu-sm bg-base-100 border border-base-300 rounded-box shadow-lg w-44 z-30">
        <li className="menu-title">Mover a</li>
        {columnas.filter((e) => e.value !== p.estado).map((e) => (
          <li key={e.value}>
            <button onClick={() => { cerrarMenu(); onMover(p.id, e.value) }}>
              <span className={`size-2 rounded-full ${e.punto.className}`} style={e.punto.style} />
              {e.label}
            </button>
          </li>
        ))}
        <li className="mt-1 border-t border-base-300 pt-1">
          <button onClick={() => { cerrarMenu(); onAbrir(p.id) }}>Abrir</button>
        </li>
        <li>
          <button className="text-error" onClick={() => { cerrarMenu(); onBorrar(p) }}>Eliminar</button>
        </li>
      </ul>
    </>
  )
}

/** Menú ⋯ de una fila: con ratón aparece al pasar por encima; en táctil está siempre */
export function MenuTarea(props) {
  return (
    <div onClick={(e) => e.stopPropagation()} className="dropdown dropdown-end shrink-0 md:opacity-0 md:group-hover/card:opacity-100 focus-within:opacity-100">
      <BotonMenuTarea {...props} />
    </div>
  )
}

// Etiqueta con la asignatura (cada una con su color) y el icono de Classroom/Moodle si viene de ahí
export function EtiquetaOrigen({ proyecto, className = 'mt-2' }) {
  const origen = integracionDe(proyecto)
  const asignatura = asignaturaDe(proyecto)
  if (!asignatura && !origen) return null
  const Icono = origen?.Icono
  if (!asignatura)
    return (
      <span className={`${className} inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${origen.color}`}>
        <Icono className="size-3.5 shrink-0" />
        <span className="truncate">{origen.corto}</span>
      </span>
    )
  return (
    <span
      className={`${className} inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium`}
      style={colorAsignatura(asignatura).etiqueta}
      title={origen ? `${asignatura} · ${origen.nombre}` : asignatura}
    >
      {Icono ? <Icono className="size-3.5 shrink-0" /> : <span className="size-1.5 shrink-0 rounded-full bg-current" />}
      <span className="truncate">{asignatura}</span>
    </span>
  )
}
