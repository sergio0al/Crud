import { useState } from 'react'
import { COLORES, TEMA_INICIAL, cargarTema, esHex, guardarTema } from '../tema'
import { actualizarPerfil } from '../auth'
import { supabase } from '../supabase'
import { PREFERENCIAS_INICIALES, TIPOS_NOTIFICACION } from '../notificaciones'
import { IconoCheck, IconoPrioridad } from './Iconos'
import Avatar, { ElegirFoto } from './Avatar'
import { subirFotoPerfil } from '../fotos'
import { InsigniaPro, PlanActual } from './Pro'

const MODOS = [
  { value: 'claro', label: 'Claro' },
  { value: 'oscuro', label: 'Oscuro' },
  { value: 'sistema', label: 'Sistema' },
]

const OPCIONES_ESQUINAS = [
  { value: 'rectas', label: 'Rectas', clase: 'rounded-sm' },
  { value: 'suaves', label: 'Suaves', clase: 'rounded-lg' },
  { value: 'redondas', label: 'Redondas', clase: 'rounded-2xl' },
]

export default function Configuracion({ usuario, onActualizarUsuario, integraciones, onIntegracion, plan, onPro }) {
  // Color principal y esquinas: solo Pro (volver a lo de serie siempre se puede)
  const soloPro = (motivo, accion) => (valorDeSerie) => (plan?.esPro || valorDeSerie ? accion() : onPro(motivo))
  const titPro = (texto) => (plan?.esPro ? texto : <span className="flex items-center gap-1.5">{texto} <InsigniaPro /></span>)
  const [tema, setTema] = useState(cargarTema)
  const [hex, setHex] = useState(tema.color ?? '')

  const cambiar = (campos) => {
    const nuevo = { ...tema, ...campos }
    setTema(nuevo)
    guardarTema(nuevo) // se aplica al momento en toda la app
    // y se guarda en el perfil para que te siga en cualquier dispositivo
    onActualizarUsuario({ tema: nuevo })
    actualizarPerfil(usuario.id, { tema: nuevo }).catch(() => {})
  }

  // Preferencias de notificaciones (van dentro del tema para que se guarden en el perfil)
  const avisos = { ...PREFERENCIAS_INICIALES, ...(tema.notificaciones ?? {}) }
  const cambiarAviso = (clave, valor) => cambiar({ notificaciones: { ...avisos, [clave]: valor } })
  const [permisoSistema, setPermisoSistema] = useState(() => ('Notification' in window ? Notification.permission : 'denied'))
  const cambiarCorreo =(clave, valor) => cambiar({ notificaciones: { ...avisos, correo: { ...(avisos.correo ?? {}), [clave]: valor } } })

  // Correo de prueba (Edge Function "correo")
  const [prueba, setPrueba] = useState({ estado: null, texto: '' })
  const enviarPrueba = async () => {
    setPrueba({ estado: 'enviando', texto: '' })
    const { data, error } = await supabase.functions.invoke('correo', { body: { accion: 'prueba', app: window.location.origin } })
    if (error) {
      let mensaje = 'No se pudo enviar el correo de prueba'
      try {
        mensaje = (await error.context.json()).error ?? mensaje
      } catch {
        /* sin cuerpo */
      }
      setPrueba({ estado: 'error', texto: mensaje })
    } else setPrueba({ estado: 'ok', texto: `Enviado a ${data.email}. Mira también en spam.` })
  }

  const elegirColor = (color) =>
    soloPro('Los colores personalizados son del plan Pro.', () => {
      setHex(color ?? '')
      cambiar({ color })
    })(color === null)
  const elegirEsquinas = (esquinas) =>
    soloPro('Cambiar las esquinas es del plan Pro.', () => cambiar({ esquinas }))(esquinas === TEMA_INICIAL.esquinas)
  // Lo que se ve: sin Pro, lo de serie (aunque haya algo guardado de cuando era Pro)
  const temaVisto = plan?.esPro ? tema : { ...tema, color: null, esquinas: TEMA_INICIAL.esquinas }

  return (
    <div className="p-4 md:p-8 max-w-4xl space-y-4">
      {plan && (
        <>
          <div>
            <h2 className="text-base font-semibold">Tu plan</h2>
            <p className="text-sm text-base-content/60">Gratis para siempre, o Pro para tablas sin límite y más.</p>
          </div>
          <Tarjeta titulo="Plan" descripcion="El pago lo gestiona Stripe: Trazenda no ve ni guarda los datos de tu tarjeta.">
            <PlanActual plan={plan} onMejorar={() => onPro()} />
          </Tarjeta>
        </>
      )}

      <div className={plan ? 'pt-4' : ''}>
        <h2 className="text-base font-semibold">Perfil</h2>
        <p className="text-sm text-base-content/60">Tu foto se ve en el menú, en tus comentarios y en las tablas compartidas.</p>
      </div>

      <Tarjeta titulo="Foto de perfil" descripcion="Se recorta en cuadrado. JPG, PNG o WebP.">
        <FotoPerfil usuario={usuario} onActualizarUsuario={onActualizarUsuario} />
      </Tarjeta>

      <div className="pt-4">
        <h2 className="text-base font-semibold">Apariencia</h2>
        <p className="text-sm text-base-content/60">Los cambios se aplican al momento y se guardan en tu cuenta.</p>
      </div>

      <Tarjeta titulo="Modo" descripcion="Claro, oscuro o el mismo que tu sistema operativo.">
        <div className="join">
          {MODOS.map((m) => (
            <button
              key={m.value}
              className={`btn btn-sm join-item ${tema.modo === m.value ? 'btn-primary' : 'bg-base-100 border-base-300'}`}
              onClick={() => cambiar({ modo: m.value })}
            >
              {m.label}
            </button>
          ))}
        </div>
      </Tarjeta>

      <Tarjeta titulo={titPro('Color principal')} descripcion="Botones, avatares, elementos activos y resaltados.">
        <div className="flex flex-wrap gap-2.5">
          <Muestra
            titulo="Por defecto"
            activa={!temaVisto.color}
            onClick={() => elegirColor(null)}
            estilo={{ background: 'conic-gradient(var(--color-base-300) 0 50%, var(--color-base-content) 0 100%)' }}
          />
          {COLORES.map((c) => (
            <Muestra
              key={c.valor}
              titulo={c.nombre}
              activa={temaVisto.color?.toLowerCase() === c.valor}
              onClick={() => elegirColor(c.valor)}
              estilo={{ background: c.valor }}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="color"
              className="size-9 cursor-pointer rounded-field border border-base-300 bg-transparent p-0.5"
              value={esHex(temaVisto.color ?? '') ? temaVisto.color : '#1f3d2b'}
              onClick={(e) => {
                if (!plan?.esPro) {
                  e.preventDefault()
                  onPro('Los colores personalizados son del plan Pro.')
                }
              }}
              onChange={(e) => elegirColor(e.target.value)}
            />
            Personalizado
          </label>
          <label className="input input-sm w-36 font-mono">
            <span className="text-base-content/50">HEX</span>
            <input
              value={plan?.esPro ? hex : ''}
              placeholder="#1f3d2b"
              readOnly={!plan?.esPro}
              onFocus={() => !plan?.esPro && onPro('Los colores personalizados son del plan Pro.')}
              maxLength={7}
              onChange={(e) => {
                const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`
                setHex(e.target.value)
                if (esHex(v)) cambiar({ color: v.toLowerCase() })
              }}
            />
          </label>
        </div>
      </Tarjeta>

      <Tarjeta titulo={titPro('Esquinas')} descripcion="Lo redondeados que se ven botones, tarjetas y ventanas.">
        <div className="flex flex-wrap gap-3">
          {OPCIONES_ESQUINAS.map((o) => (
            <button
              key={o.value}
              onClick={() => elegirEsquinas(o.value)}
              className={`flex flex-col items-center gap-2 px-4 py-3 rounded-box border text-sm transition ${
                temaVisto.esquinas === o.value ? 'border-primary bg-primary/5 font-medium' : 'border-base-300 hover:bg-base-200/60'
              }`}
            >
              <span className={`block w-12 h-8 border-2 border-base-content/40 ${o.clase}`} />
              {o.label}
            </button>
          ))}
        </div>
      </Tarjeta>

      <Tarjeta titulo="Vista previa" descripcion="Así se ven los elementos con tu tema.">
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-primary btn-sm">Nuevo proyecto</button>
          <button className="btn btn-sm">Secundario</button>
          <span className="badge badge-primary">Etiqueta</span>
          <input type="checkbox" className="toggle toggle-primary" defaultChecked aria-label="Interruptor de ejemplo" />
          <span className="grid place-items-center size-8 rounded-full bg-primary text-primary-content text-xs font-medium">SA</span>
          <a className="link link-primary text-sm">Un enlace</a>
        </div>
        <div className="mt-4 max-w-xs rounded-lg border border-base-300 bg-base-100 p-3.5">
          <p className="text-sm font-medium">Tarjeta de ejemplo</p>
          <p className="mt-1 text-xs text-base-content/60">Así se verán las tareas en el tablero.</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-base-content/60">
            PRJ-1
            <span className="ml-auto"><IconoPrioridad prioridad="alta" /></span>
            <span className="grid place-items-center size-6 rounded-full bg-primary text-primary-content text-[10px]">SA</span>
          </div>
        </div>
      </Tarjeta>

      <div className="pt-4">
        <h2 className="text-base font-semibold">Notificaciones</h2>
        <p className="text-sm text-base-content/60">Elige qué avisos ves en el resumen y cuáles te llegan también por correo.</p>
      </div>

      <Tarjeta titulo="Qué quieres recibir" descripcion="“App”: en el recuadro de Notificaciones del resumen. “Correo”: además, un correo a tu dirección. Se guarda en tu cuenta.">
        <div className="flex justify-end gap-4 pb-1 pr-0.5 text-[11px] font-medium text-base-content/50">
          <span className="w-9 text-center">App</span>
          <span className="w-9 text-center">Correo</span>
        </div>
        <ul className="divide-y divide-base-300">
          {TIPOS_NOTIFICACION.map((t) => (
            <Interruptor key={t.clave} titulo={t.titulo} texto={t.texto}
              activo={avisos[t.clave]} onCambiar={(v) => cambiarAviso(t.clave, v)}
              correo={Boolean(avisos.correo?.[t.clave])} onCorreo={(v) => cambiarCorreo(t.clave, v)} />
          ))}
          <Interruptor titulo="También lo que hago yo" texto="Mostrar en el resumen mis propias acciones, como mover mis tareas. Nunca llegan por correo."
            activo={avisos.propias} onCambiar={(v) => cambiarAviso('propias', v)} />
        </ul>
        <div className="flex flex-wrap items-center gap-3 pt-3 mt-1 border-t border-base-300">
          <button className="btn btn-sm" disabled={prueba.estado === 'enviando'} onClick={enviarPrueba}>
            {prueba.estado === 'enviando' && <span className="loading loading-spinner loading-xs" />}
            Enviarme un correo de prueba
          </button>
          {prueba.texto && <span className={`text-xs ${prueba.estado === 'error' ? 'text-error' : 'text-success'}`}>{prueba.texto}</span>}
        </div>
      </Tarjeta>

      <Tarjeta titulo={titPro('Mensajes del chat')} descripcion="Avisos de los mensajes nuevos de tus tablas compartidas, estés en el apartado que estés. Se guarda en tu cuenta.">
        <ul className="divide-y divide-base-300">
          <Interruptor titulo="Aviso en la app" texto="Un recuadro arriba a la derecha con el mensaje; al pulsarlo se abre el chat."
            activo={avisos.chatAviso} onCambiar={(v) => cambiarAviso('chatAviso', v)} />
          <Interruptor titulo="Sonido" texto="Un sonidito corto con cada mensaje nuevo."
            activo={avisos.chatSonido && avisos.chatAviso} onCambiar={(v) => cambiarAviso('chatSonido', v)} />
          <Interruptor titulo="Aviso del sistema" texto={permisoSistema === 'denied'
              ? 'El navegador tiene bloqueadas las notificaciones de esta web: actívalas en los ajustes del sitio.'
              : 'Si tienes la app en otra pestaña o minimizada, una notificación del sistema.'}
            activo={avisos.chatSistema && avisos.chatAviso && permisoSistema === 'granted'}
            onCambiar={async (v) => {
              if (v && permisoSistema !== 'granted') {
                if (!('Notification' in window)) return
                const permiso = await Notification.requestPermission()
                setPermisoSistema(permiso)
                if (permiso !== 'granted') return
              }
              cambiarAviso('chatSistema', v)
            }} />
        </ul>
      </Tarjeta>

      <div className="pt-4">
        <h2 className="text-base font-semibold">Integraciones</h2>
        <p className="text-sm text-base-content/60">Conecta servicios externos para crear proyectos automáticamente.</p>
      </div>

      {integraciones.map(({ clave, info, estadoTexto }) => (
        <Tarjeta key={clave} titulo={info.nombre} descripcion={info.descripcion}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`grid place-items-center size-10 rounded-lg ${info.color}`}>
              <info.Icono className="size-5" />
            </span>
            <span className="flex items-center gap-2 text-sm flex-1">
              <span className={`size-2 rounded-full ${estadoTexto === 'conectado' ? 'bg-success' : estadoTexto === 'error' ? 'bg-error' : 'bg-base-content/20'}`} />
              {estadoTexto === 'conectado' ? 'Conectado' : estadoTexto === 'error' ? 'Conectado con errores' : 'Sin conectar'}
            </span>
            <button className="btn btn-sm" onClick={() => onIntegracion(clave)}>
              {estadoTexto === 'desconectado' ? 'Conectar' : 'Gestionar'}
            </button>
          </div>
        </Tarjeta>
      ))}

      <div className="flex justify-end">
        <button
          className="btn btn-sm btn-ghost"
          onClick={() => {
            setHex('')
            cambiar({ ...TEMA_INICIAL })
          }}
        >
          Restablecer tema
        </button>
      </div>
    </div>
  )
}

function FotoPerfil({ usuario, onActualizarUsuario }) {
  const [estado, setEstado] = useState({ cargando: false, error: '' })

  const guardar = async (foto) => {
    await actualizarPerfil(usuario.id, { foto })
    onActualizarUsuario({ foto })
  }
  const elegir = async (archivo) => {
    setEstado({ cargando: true, error: '' })
    try {
      await guardar(await subirFotoPerfil(usuario.id, archivo))
      setEstado({ cargando: false, error: '' })
    } catch (err) {
      setEstado({ cargando: false, error: err.message })
    }
  }
  const quitar = async () => {
    setEstado({ cargando: true, error: '' })
    try {
      await guardar(null)
      setEstado({ cargando: false, error: '' })
    } catch (err) {
      setEstado({ cargando: false, error: err.message })
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar nombre={usuario.nombre} foto={usuario.foto} className="size-16 text-xl" />
      <div className="flex flex-wrap gap-2">
        <ElegirFoto onElegir={elegir} disabled={estado.cargando}>
          {estado.cargando && <span className="loading loading-spinner loading-xs" />}
          {usuario.foto ? 'Cambiar foto' : 'Subir foto'}
        </ElegirFoto>
        {usuario.foto && (
          <button className="btn btn-sm btn-ghost" disabled={estado.cargando} onClick={quitar}>Quitar</button>
        )}
      </div>
      {estado.error && <p className="w-full text-xs text-error">{estado.error}</p>}
    </div>
  )
}

// Fila con el interruptor de "App" y, si se pasa onCorreo, el de "Correo"
function Interruptor({ titulo, texto, activo, onCambiar, correo, onCorreo }) {
  return (
    <li className="flex items-center gap-4 py-2.5">
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium">{titulo}</span>
        <span className="block text-xs text-base-content/60">{texto}</span>
      </span>
      <input type="checkbox" className="toggle toggle-sm toggle-primary" checked={activo} aria-label={`${titulo} en la app`}
        onChange={(e) => onCambiar(e.target.checked)} />
      {onCorreo ? (
        <input type="checkbox" className="toggle toggle-sm toggle-primary" checked={correo} aria-label={`${titulo} por correo`}
          onChange={(e) => onCorreo(e.target.checked)} />
      ) : (
        <span className="w-9" />
      )}
    </li>
  )
}

function Tarjeta({ titulo, descripcion, children }) {
  return (
    <section className="rounded-xl border border-base-300 bg-base-100 p-5 grid gap-4 md:grid-cols-[220px_1fr]">
      <div>
        <h3 className="text-sm font-semibold">{titulo}</h3>
        <p className="text-xs text-base-content/60 mt-0.5">{descripcion}</p>
      </div>
      <div>{children}</div>
    </section>
  )
}

function Muestra({ titulo, activa, onClick, estilo }) {
  return (
    <button
      title={titulo}
      aria-label={titulo}
      onClick={onClick}
      style={estilo}
      className={`relative grid place-items-center size-9 rounded-full border border-base-300 transition hover:scale-110 ${
        activa ? 'ring-2 ring-offset-2 ring-offset-base-100 ring-base-content' : ''
      }`}
    >
      {activa && <IconoCheck className="size-4 text-white drop-shadow" />}
    </button>
  )
}
