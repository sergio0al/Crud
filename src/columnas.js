// Nombre y color personalizados de las columnas de un tablero.
// Se guardan como { por_hacer: { nombre, color }, ... }:
//   - tablero personal → en el perfil (usuario.tema.columnas)
//   - tabla compartida → en tableros.columnas (solo la cambia el propietario y la ven todos)
// color es una clave de COLORES_COLUMNA o null (el color de siempre, que sigue el tema).
import { ESTADOS } from './constants'

export const COLORES_COLUMNA = [
  { clave: 'gris', nombre: 'Gris', hex: '#8b8d98' },
  { clave: 'rojo', nombre: 'Rojo', hex: '#e5484d' },
  { clave: 'naranja', nombre: 'Naranja', hex: '#f76b15' },
  { clave: 'ambar', nombre: 'Ámbar', hex: '#d29a00' },
  { clave: 'verde', nombre: 'Verde', hex: '#30a46c' },
  { clave: 'turquesa', nombre: 'Turquesa', hex: '#12a594' },
  { clave: 'azul', nombre: 'Azul', hex: '#3e63dd' },
  { clave: 'celeste', nombre: 'Celeste', hex: '#0090ff' },
  { clave: 'violeta', nombre: 'Violeta', hex: '#8e4ec6' },
  { clave: 'rosa', nombre: 'Rosa', hex: '#d6409f' },
]

export const MAX_NOMBRE_COLUMNA = 30

// Colores por defecto (clases del tema)
const PUNTO_TEMA = {
  por_hacer: 'bg-base-content/40',
  en_curso: 'bg-info',
  en_revision: 'bg-warning',
  pruebas: 'bg-secondary',
  hecho: 'bg-success',
}
const ETIQUETA_TEMA = {
  por_hacer: 'bg-base-200 text-base-content border-base-300 hover:bg-base-300',
  en_curso: 'bg-info/15 text-info border-info/30 hover:bg-info/25',
  en_revision: 'bg-warning/15 text-warning border-warning/30 hover:bg-warning/25',
  pruebas: 'bg-secondary/15 text-secondary border-secondary/30 hover:bg-secondary/25',
  hecho: 'bg-success/15 text-success border-success/30 hover:bg-success/25',
}

const hexDe = (clave) => COLORES_COLUMNA.find((c) => c.clave === clave)?.hex ?? null

/** Deja solo lo válido (estados conocidos, nombres recortados, colores de la paleta) */
export function limpiarColumnas(columnas) {
  const limpio = {}
  for (const { value } of ESTADOS) {
    const c = columnas?.[value]
    if (!c || typeof c !== 'object') continue
    const nombre = typeof c.nombre === 'string' ? c.nombre.trim().slice(0, MAX_NOMBRE_COLUMNA) : ''
    const color = hexDe(c.color) ? c.color : null
    if (nombre || color) limpio[value] = { ...(nombre && { nombre }), ...(color && { color }) }
  }
  return limpio
}

/**
 * Las columnas del tablero con su nombre y su estilo ya resueltos:
 * { value, label, labelOriginal, color, punto: { className, style }, etiqueta: { className, style } }
 */
export function columnasDe(personalizadas) {
  const p = limpiarColumnas(personalizadas)
  return ESTADOS.map((e) => {
    const hex = hexDe(p[e.value]?.color)
    return {
      ...e,
      labelOriginal: e.label,
      label: p[e.value]?.nombre || e.label,
      color: p[e.value]?.color ?? null,
      punto: hex ? { className: '', style: { backgroundColor: hex } } : { className: PUNTO_TEMA[e.value] },
      etiqueta: hex
        ? { className: 'hover:brightness-95', style: { backgroundColor: `${hex}22`, color: hex, borderColor: `${hex}55` } }
        : { className: ETIQUETA_TEMA[e.value] },
    }
  })
}

export const columnaDe = (columnas, estado) => columnas.find((c) => c.value === estado) ?? columnas[0]
