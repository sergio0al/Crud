// Formas de ver un tablero. Cada usuario elige la suya para cada tablero (el personal y cada tabla compartida):
// se guarda en su perfil como tema.vistas = { personal: 'lista', '<id de la tabla>': 'tabla' }.
import { IconoCalendario, IconoCuadricula, IconoFilas, IconoLista, IconoTablero } from './components/Iconos'

export const VISTAS = [
  { value: 'columnas', label: 'Columnas', texto: 'Una columna por estado', Icono: IconoTablero },
  { value: 'lista', label: 'Lista', texto: 'Filas agrupadas por estado', Icono: IconoLista },
  { value: 'tabla', label: 'Tabla', texto: 'Todos los datos en filas', Icono: IconoFilas },
  { value: 'tarjetas', label: 'Tarjetas', texto: 'Cuadrícula de tarjetas', Icono: IconoCuadricula },
  { value: 'fechas', label: 'Fechas', texto: 'Por cercanía de la entrega', Icono: IconoCalendario },
]

const claveDe = (tableroId) => tableroId ?? 'personal'

export const vistaDe = (tema, tableroId) => {
  const v = tema?.vistas?.[claveDe(tableroId)]
  return VISTAS.some((o) => o.value === v) ? v : 'columnas'
}

export const conVista = (tema, tableroId, vista) => ({ ...(tema ?? {}), vistas: { ...tema?.vistas, [claveDe(tableroId)]: vista } })
