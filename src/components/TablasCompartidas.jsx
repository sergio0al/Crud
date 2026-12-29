import { useEffect, useState } from 'react'
import Avatar, { ElegirFoto } from './Avatar'
import { guardarFotoTabla, subirFotoTabla } from '../fotos'
import { colorAsignatura } from '../asignaturas'
import Modal from './Modal'
import { IconoCerrar, IconoPuntos, IconoUsuarios } from './Iconos'
import { InsigniaPro } from './Pro'
import { LIMITES, esErrorPro, textoPro } from '../plan'
import { COLORES_COLUMNA, MAX_NOMBRE_COLUMNA, columnaDe, columnasDe, limpiarColumnas } from '../columnas'

const cerrarMenu = () => document.activeElement?.blur()

/** Foto de la tabla o, si no tiene, cuadradito de color con su inicial (cada tabla tiene siempre el mismo color) */
export function IconoTabla({ nombre, foto, className = 'size-[18px] text-[10px]' }) {
  const [fallida, setFallida] = useState(null) // la foto que no cargó
  if (foto && fallida !== foto)
    return <img src={foto} alt={nombre} onError={() => setFallida(foto)} className={`shrink-0 rounded-md object-cover bg-base-200 ${className}`} />
  return (
    <span
      className={`grid place-items-center shrink-0 rounded-md font-bold text-white ${className}`}
      style={colorAsignatura(nombre).punto}
    >
      {nombre.trim()[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

/** Barra encima del tablero cuando se está viendo una tabla compartida */
export function CabeceraTabla({ tablero, extra, onCompartir, onRenombrar, onEliminar, onSalir }) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 md:px-8 pt-5">
      <IconoTabla nombre={tablero.nombre} foto={tablero.foto} className="size-9 text-base rounded-lg" />
      <div className="min-w-0 grow basis-[calc(100%-3rem)] sm:basis-0">
        <h2 className="text-base font-semibold truncate">{tablero.nombre}</h2>
        <p className="text-xs text-base-content/60">
          Tabla compartida · {tablero.miembros} {tablero.miembros === 1 ? 'miembro' : 'miembros'}
          {tablero.soyPropietario ? ' · eres el propietario' : ''}
        </p>
      </div>
      {extra}
      <button className="btn btn-sm bg-base-100 border-base-300 font-normal" onClick={onCompartir}>
        <IconoUsuarios className="size-4" />
        {tablero.soyPropietario ? 'Compartir' : 'Miembros'}
      </button>
      <div className="dropdown dropdown-end max-sm:ml-auto">
        <div tabIndex={0} role="button" className="btn btn-sm btn-square bg-base-100 border-base-300" aria-label="Más opciones de la tabla">
          <IconoPuntos className="size-4" />
        </div>
        <ul tabIndex={0} className="dropdown-content menu menu-sm bg-base-100 border border-base-300 rounded-box shadow-lg w-48 z-30 mt-1">
          {tablero.soyPropietario ? (
            <>
              <li><button onClick={() => { cerrarMenu(); onRenombrar() }}>Cambiar nombre</button></li>
              <li><button className="text-error" onClick={() => { cerrarMenu(); onEliminar() }}>Eliminar tabla</button></li>
            </>
          ) : (
            <li><button className="text-error" onClick={() => { cerrarMenu(); onSalir() }}>Salir de la tabla</button></li>
          )}
        </ul>
      </div>
    </div>
  )
}

/** Cambiar el nombre y el color de las columnas de un tablero */
export function ModalColumnas({ inicial, compartida, onGuardar, onCerrar }) {
  const [valores, setValores] = useState(() => limpiarColumnas(inicial))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const columnas = columnasDe(valores)

  const cambiar = (estado, campos) =>
    setValores((v) => ({ ...v, [estado]: { ...v[estado], ...campos } }))

  const enviar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    try {
      await onGuardar(limpiarColumnas(valores))
      onCerrar()
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal ancho="max-w-lg" onCerrar={onCerrar}>
      <form onSubmit={enviar}>
        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold">Columnas del tablero</h3>
            <p className="text-sm text-base-content/60">
              {compartida ? 'Todos los miembros de la tabla verán estos nombres y colores.' : 'Solo cambia tu tablero personal.'}
            </p>
          </div>
          <ul className="space-y-3">
            {columnas.map((col) => (
              <li key={col.value} className="rounded-lg border border-base-300 p-3 space-y-2.5">
                <label className="input input-sm w-full">
                  <span className={`size-2.5 shrink-0 rounded-full ${col.punto.className}`} style={col.punto.style} />
                  <input
                    value={valores[col.value]?.nombre ?? ''}
                    placeholder={col.labelOriginal}
                    maxLength={MAX_NOMBRE_COLUMNA}
                    aria-label={`Nombre de la columna ${col.labelOriginal}`}
                    onChange={(e) => cambiar(col.value, { nombre: e.target.value })}
                  />
                </label>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Color de ${col.label}`}>
                  <Muestra activa={!col.color} titulo="Color del tema" onClick={() => cambiar(col.value, { color: null })}>
                    <span className={`size-full rounded-full ${columnaDe(columnasDe(), col.value).punto.className}`} />
                  </Muestra>
                  {COLORES_COLUMNA.map((c) => (
                    <Muestra key={c.clave} activa={col.color === c.clave} titulo={c.nombre} onClick={() => cambiar(col.value, { color: c.clave })}>
                      <span className="size-full rounded-full" style={{ backgroundColor: c.hex }} />
                    </Muestra>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {error && <p className="text-sm text-error">{error}</p>}
        </div>
        <div className="flex items-center gap-2 px-6 py-4 border-t border-base-300 bg-base-200/50">
          <button type="button" className="btn btn-sm btn-ghost mr-auto" onClick={() => setValores({})} disabled={!Object.keys(valores).length}>
            Restablecer
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onCerrar}>Cancelar</button>
          <button className="btn btn-sm btn-primary" disabled={guardando}>
            {guardando && <span className="loading loading-spinner loading-xs" />}
            Guardar
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Muestra({ activa, titulo, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={activa}
      title={titulo}
      aria-label={titulo}
      onClick={onClick}
      className={`grid size-6 place-items-center rounded-full p-0.5 border-2 transition ${activa ? 'border-base-content' : 'border-transparent hover:border-base-content/30'}`}
    >
      {children}
    </button>
  )
}

/** Crear una tabla nueva o cambiarle el nombre */
export function ModalNombreTabla({ titulo, inicial = '', boton, onGuardar, onCerrar, onPro }) {
  const [nombre, setNombre] = useState(inicial)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (!nombre.trim()) return setError('Ponle un nombre a la tabla')
    setGuardando(true)
    try {
      await onGuardar(nombre.trim())
      onCerrar()
    } catch (err) {
      if (esErrorPro(err.message) && onPro) {
        onCerrar()
        return onPro(textoPro(err.message))
      }
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal ancho="max-w-md" onCerrar={onCerrar}>
      <form onSubmit={enviar}>
        <div className="p-6 space-y-4">
          <h3 className="text-base font-semibold">{titulo}</h3>
          <div className="flex items-center gap-3">
            <IconoTabla nombre={nombre || '?'} className="size-10 text-lg rounded-lg" />
            <input
              autoFocus
              className="input w-full"
              placeholder="Ej.: Proyecto final DAW, Grupo de M0612..."
              value={nombre}
              maxLength={80}
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-error">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 px-6 py-4 border-t border-base-300 bg-base-200/50">
          <button type="button" className="btn btn-sm btn-ghost" onClick={onCerrar}>Cancelar</button>
          <button className="btn btn-sm btn-primary" disabled={guardando}>
            {guardando && <span className="loading loading-spinner loading-xs" />}
            {boton}
          </button>
        </div>
      </form>
    </Modal>
  )
}

/** Foto de la tabla: solo la cambia el propietario */
function FotoTabla({ tablero, onError, esPro, onPro }) {
  const [cargando, setCargando] = useState(false)
  const cambiar = async (obtener) => {
    onError('')
    setCargando(true)
    try {
      await guardarFotoTabla(tablero.id, await obtener())
    } catch (err) {
      if (esErrorPro(err.message)) onPro(textoPro(err.message))
      else onError(err.message)
    } finally {
      setCargando(false)
    }
  }
  return (
    <div className="flex items-center gap-3">
      <IconoTabla nombre={tablero.nombre} foto={tablero.foto} className="size-12 text-xl rounded-lg" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium flex items-center gap-1.5">Foto de la tabla {!esPro && <InsigniaPro />}</p>
        <p className="text-xs text-base-content/50">La ven todos los miembros en el menú.</p>
      </div>
      {!esPro ? (
        <button className="btn btn-sm" onClick={() => onPro('La foto de las tablas es del plan Pro.')}>Subir foto</button>
      ) : (
      <ElegirFoto className="btn btn-sm" disabled={cargando} onElegir={(archivo) => cambiar(() => subirFotoTabla(tablero.id, archivo))}>
        {cargando && <span className="loading loading-spinner loading-xs" />}
        {tablero.foto ? 'Cambiar' : 'Subir foto'}
      </ElegirFoto>
      )}
      {tablero.foto && (
        <button className="btn btn-sm btn-ghost" disabled={cargando} onClick={() => cambiar(async () => null)}>Quitar</button>
      )}
    </div>
  )
}

/** Invitaciones a tablas que me han hecho: hasta que no acepto no entro en la tabla */
export function InvitacionesRecibidas({ invitaciones, onAceptar, onRechazar }) {
  const [ocupada, setOcupada] = useState(null) // id de la invitación que se está respondiendo
  const [error, setError] = useState('')
  if (!invitaciones?.length) return null

  const responder = async (inv, accion) => {
    setError('')
    setOcupada(inv.id)
    try {
      await accion(inv)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupada(null)
    }
  }

  return (
    <div className="m-4 md:mx-8 space-y-2">
      {invitaciones.map((inv) => (
        <div key={inv.id} className="alert bg-base-100 border-base-300 text-sm flex flex-wrap">
          <IconoTabla nombre={inv.nombre} foto={inv.foto} className="size-8 text-sm rounded-lg" />
          <span className="flex-1 min-w-60">
            <strong>{inv.invitado_por}</strong> te invita a la tabla compartida <strong>{inv.nombre}</strong>.
            <span className="block text-xs text-base-content/60">
              Si aceptas, sus miembros verán tu nombre, tu correo y tu foto, y podréis editar juntos sus tareas.
            </span>
          </span>
          <div className="flex gap-2">
            <button className="btn btn-sm btn-ghost" disabled={ocupada === inv.id} onClick={() => responder(inv, onRechazar)}>
              Rechazar
            </button>
            <button className="btn btn-sm btn-primary" disabled={ocupada === inv.id} onClick={() => responder(inv, onAceptar)}>
              {ocupada === inv.id && <span className="loading loading-spinner loading-xs" />}
              Aceptar
            </button>
          </div>
        </div>
      ))}
      {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
    </div>
  )
}

/** Miembros de la tabla: el propietario invita por correo y puede quitar a otros */
export function ModalCompartir({ tablero, usuarioId, api, onCerrar, esPro = true, onPro }) {
  const [miembros, setMiembros] = useState(null)
  const [pendientes, setPendientes] = useState(null) // invitaciones sin responder (null si falta invitaciones.sql)
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const ocupados = (miembros?.length ?? 0) + (pendientes?.length ?? 0) // el plan gratis cuenta también las pendientes

  const cargar = () =>
    Promise.all([api.miembros(tablero.id), tablero.soyPropietario ? api.pendientes(tablero.id) : null])
      .then(([m, p]) => {
        setMiembros(m)
        setPendientes(p)
      })
      .catch((err) => setError(err.message))

  useEffect(() => {
    cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablero.id])

  const invitar = async (e) => {
    e.preventDefault()
    if (!correo.trim()) return
    setError('')
    setAviso('')
    if (!esPro && miembros && ocupados >= LIMITES.miembros)
      return onPro(`Con el plan gratis una tabla puede tener hasta ${LIMITES.miembros} miembros (contando las invitaciones pendientes). Hazte Pro para añadir a más personas.`)
    setEnviando(true)
    try {
      await api.invitar(tablero.id, correo)
      // Mismo mensaje tenga cuenta o no: la app no dice qué correos usan Trazenda
      setAviso(`Invitación enviada a ${correo.trim().toLowerCase()}. Si tiene cuenta, la verá al entrar en Trazenda y tendrá que aceptarla.`)
      setCorreo('')
      await cargar()
    } catch (err) {
      if (esErrorPro(err.message)) return onPro(textoPro(err.message))
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const quitar = async (m) => {
    setError('')
    try {
      await api.quitar(tablero.id, m.user_id)
      await cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  const cancelar = async (inv) => {
    setError('')
    setAviso('')
    try {
      await api.cancelarInvitacion(inv.id)
      await cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal ancho="max-w-lg" onCerrar={onCerrar}>
      <div className="flex items-center gap-3 px-6 pt-5 pb-4 border-b border-base-300">
        <IconoTabla nombre={tablero.nombre} foto={tablero.foto} className="size-8 text-sm rounded-lg" />
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold truncate">{tablero.soyPropietario ? 'Compartir' : 'Miembros'} · {tablero.nombre}</h3>
          <p className="text-xs text-base-content/60">Todos los miembros ven y editan las tareas de esta tabla.</p>
        </div>
        <button className="btn btn-sm btn-square btn-ghost" onClick={onCerrar} aria-label="Cerrar">
          <IconoCerrar className="size-4" />
        </button>
      </div>

      <div className="p-6 space-y-5">
        {tablero.soyPropietario && <FotoTabla tablero={tablero} onError={setError} esPro={esPro} onPro={onPro} />}

        {tablero.soyPropietario && (
          <form onSubmit={invitar} className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="correo-invitar">Invitar a una persona</label>
            <div className="flex gap-2">
              <input
                id="correo-invitar"
                type="email"
                className="input flex-1"
                placeholder="correo@ejemplo.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
              <button className="btn btn-primary" disabled={enviando || !correo.trim()}>
                {enviando && <span className="loading loading-spinner loading-xs" />}
                Invitar
              </button>
            </div>
            <p className="text-xs text-base-content/50">
              Escribe el correo de su cuenta. No entrará en la tabla hasta que acepte la invitación.
              {!esPro && miembros && ` Plan gratis: ${ocupados} de ${LIMITES.miembros} (miembros e invitaciones).`}
            </p>
          </form>
        )}

        {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
        {aviso && <div role="status" className="alert alert-success alert-soft py-2 text-sm">{aviso}</div>}

        {pendientes?.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">
              Invitaciones pendientes <span className="font-normal text-base-content/50">{pendientes.length}</span>
            </p>
            <ul className="divide-y divide-base-300 rounded-lg border border-base-300">
              {pendientes.map((inv) => (
                <li key={inv.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="grid place-items-center size-8 shrink-0 rounded-full border border-dashed border-base-300 text-base-content/40">
                    <IconoUsuarios className="size-4" />
                  </span>
                  <div className="flex-1 min-w-0 leading-tight">
                    <p className="text-sm truncate">{inv.email}</p>
                    <p className="text-xs text-base-content/60">Esperando respuesta</p>
                  </div>
                  <button className="btn btn-xs btn-ghost text-error" onClick={() => cancelar(inv)}>Cancelar</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="text-sm font-medium mb-2">
            Miembros {miembros && <span className="font-normal text-base-content/50">{miembros.length}</span>}
          </p>
          {!miembros ? (
            <span className="loading loading-spinner loading-sm text-base-content/40" />
          ) : (
            <ul className="divide-y divide-base-300 rounded-lg border border-base-300">
              {miembros.map((m) => (
                <li key={m.user_id} className="flex items-center gap-3 px-3 py-2.5">
                  <Avatar nombre={m.nombre} foto={m.foto} className="size-8 text-xs" />
                  <div className="flex-1 min-w-0 leading-tight">
                    <p className="text-sm truncate">
                      {m.nombre}
                      {m.user_id === usuarioId && <span className="text-base-content/50"> (tú)</span>}
                    </p>
                    <p className="text-xs text-base-content/60 truncate">{m.email}</p>
                  </div>
                  {m.rol === 'propietario' ? (
                    <span className="badge badge-sm badge-ghost">Propietario</span>
                  ) : (
                    tablero.soyPropietario && (
                      <button className="btn btn-xs btn-ghost text-error" onClick={() => quitar(m)}>Quitar</button>
                    )
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}

/** Confirmar eliminar la tabla (propietario) o salir de ella (miembro) */
export function ModalConfirmarTabla({ tablero, tipo, onConfirmar, onCerrar }) {
  const [error, setError] = useState('')
  const eliminar = tipo === 'eliminar'
  return (
    <Modal ancho="max-w-md" onCerrar={onCerrar}>
      <div className="p-6">
        <h3 className="text-base font-semibold">{eliminar ? 'Eliminar tabla' : 'Salir de la tabla'}</h3>
        <p className="mt-2 text-sm text-base-content/70">
          {eliminar ? (
            <>Se eliminará <strong className="text-base-content">{tablero.nombre}</strong> con todas sus tareas para todos los miembros. No se puede deshacer.</>
          ) : (
            <>Dejarás de ver <strong className="text-base-content">{tablero.nombre}</strong>. El propietario puede volver a añadirte.</>
          )}
        </p>
        {error && <p className="mt-3 text-sm text-error">{error}</p>}
      </div>
      <div className="flex justify-end gap-2 px-6 py-4 border-t border-base-300 bg-base-200/50">
        <button className="btn btn-sm btn-ghost" onClick={onCerrar}>Cancelar</button>
        <button
          className="btn btn-sm btn-error"
          onClick={async () => {
            try {
              await onConfirmar()
              onCerrar()
            } catch (err) {
              setError(err.message)
            }
          }}
        >
          {eliminar ? 'Eliminar' : 'Salir'}
        </button>
      </div>
    </Modal>
  )
}
