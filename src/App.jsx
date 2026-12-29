import { useCallback, useEffect, useRef, useState } from 'react'
import { actualizarPerfil, cerrarSesion, esOwner, usuarioActual } from './auth'
import { clave, useProyectos } from './hooks/useProyectos'
import Login, { ModalNuevaPassword } from './components/Login'
import Legal from './components/Legal'
import { RUTAS_LEGALES } from './legal'
import { ModalPro } from './components/Pro'
import { LIMITES, usePlan } from './plan'
import Sidebar from './components/Sidebar'
import BarraMovil from './components/BarraMovil'
import Resumen from './components/Resumen'
import Calendario from './components/Calendario'
import Novedades from './components/Novedades'
import { preferenciasDe } from './notificaciones'
import { ULTIMA_NOVEDAD, leerNovedadVista, marcarNovedadesVistas } from './novedades'
import Tablero from './components/Tablero'
import Configuracion from './components/Configuracion'
import Usuarios from './components/Usuarios'
import ProyectoPanel from './components/ProyectoPanel'
import Modal from './components/Modal'
import IntegracionConfig from './components/IntegracionConfig'
import { useIntegracion } from './hooks/useIntegracion'
import { IconoBuscar, IconoMas } from './components/Iconos'
import { supabase } from './supabase'
import { aplicarTema, permitirTemaPro } from './tema'
import { listarAsignaturas } from './asignaturas'
import { useTableros } from './hooks/useTableros'
import ChatDeTabla, { AvisosChat } from './components/Chat'
import { useAvisosChat } from './hooks/useAvisosChat'
import { CabeceraTabla, InvitacionesRecibidas, ModalColumnas, ModalCompartir, ModalConfirmarTabla, ModalNombreTabla } from './components/TablasCompartidas'
import { columnasDe } from './columnas'
import { conVista, vistaDe } from './vistas'
import Posit, { PositCargando } from './components/Posit'
import TodoHecho from './components/TodoHecho'

export default function App() {
  // Páginas legales: se ven sin iniciar sesión
  const rutaLegal = RUTAS_LEGALES[window.location.pathname] ? window.location.pathname : null
  return rutaLegal ? <Legal ruta={rutaLegal} /> : <AppConSesion />
}

function AppConSesion() {
  const [usuario, setUsuario] = useState(undefined) // undefined = comprobando sesión
  const [recuperando, setRecuperando] = useState(false) // volvió del enlace "recuperar contraseña"
  const idActual = useRef(null)
  useEffect(() => {
    idActual.current = usuario?.id ?? null
  }, [usuario])

  useEffect(() => {
    usuarioActual().then(setUsuario)
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      // Si la sesión caduca o se cierra en otra pestaña, volver al login
      if (evento === 'SIGNED_OUT') setUsuario(null)
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
      // La sesión se comparte entre pestañas: si en otra se entra con otra cuenta,
      // esta pestaña pasa a esa cuenta (si no, enseñaría a una persona actuando como otra)
      if (evento === 'SIGNED_IN' && sesion?.user && idActual.current && idActual.current !== sesion.user.id)
        usuarioActual().then(setUsuario)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // El tema guardado en el perfil sigue al usuario en cualquier dispositivo
  useEffect(() => {
    if (usuario?.tema) {
      localStorage.setItem('tema', JSON.stringify(usuario.tema))
      aplicarTema(usuario.tema)
    }
  }, [usuario])

  if (usuario === undefined)
    return (
      <div className="min-h-screen grid place-items-center bg-base-200">
        <PositCargando />
      </div>
    )
  if (!usuario) return <Login onEntrar={setUsuario} />
  return (
    <>
      <Escritorio
        key={usuario.id}
        usuario={usuario}
        onActualizarUsuario={(campos) => setUsuario((u) => ({ ...u, ...campos }))}
        onSalir={async () => {
          await cerrarSesion()
          setUsuario(null)
        }}
      />
      {recuperando && <ModalNuevaPassword onCerrar={() => setRecuperando(false)} />}
    </>
  )
}

// Parámetros con los que se vuelve de Stripe (?pro=ok, ?vista=configuracion): se leen una vez y se quitan de la URL
const parametrosIniciales = new URLSearchParams(window.location.search)
if (parametrosIniciales.has('pro') || parametrosIniciales.has('vista')) window.history.replaceState(null, '', window.location.pathname)

function Escritorio({ usuario, onSalir, onActualizarUsuario }) {
  const {
    proyectos,
    fotoDe,
    cambios,
    cargando,
    error,
    limpiarError,
    guardar,
    importar,
    actualizarFechas,
    marcarEntregadas,
    editar,
    moverA,
    borrar,
    comentar,
    borrarComentario,
    proyectosLocales,
    migrarLocales,
    descartarLocales,
  } = useProyectos(usuario)
  const [migrando, setMigrando] = useState(false)
  const [vistaElegida, setVistaElegida] = useState(() => (parametrosIniciales.get('vista') === 'configuracion' ? 'configuracion' : 'resumen'))
  // Novedades: la última que ha visto el usuario (para el punto del menú y marcar las que no había visto)
  const [novedadVista, setNovedadVista] = useState(() => leerNovedadVista(usuario.id))
  const [vistaAntes, setVistaAntes] = useState(novedadVista)
  const [chatAbierto, setChatAbierto] = useState(null) // id de la tabla cuyo chat está abierto
  const setVista = (v) => {
    setChatAbierto(null) // al cambiar de apartado se cierra el chat
    if (v === 'novedades') {
      setVistaAntes(novedadVista)
      marcarNovedadesVistas(usuario.id)
      setNovedadVista(ULTIMA_NOVEDAD)
    }
    setVistaElegida(v)
  }
  const owner = esOwner(usuario)
  // Tablas compartidas: la vista 't:<id>' muestra el tablero de esa tabla
  const tablas = useTableros(usuario.id)

  // Plan gratis / Pro
  const plan = usePlan(usuario)
  const [modalPro, setModalPro] = useState(null) // null | { motivo }
  const abrirPro = (motivo) => setModalPro({ motivo: motivo ?? '' })
  useEffect(() => {
    if (!plan.cargando) permitirTemaPro(plan.esPro)
  }, [plan.cargando, plan.esPro])
  // Vuelta de Stripe tras pagar: el aviso de Stripe puede tardar unos segundos en llegar
  const [vueltaPago, setVueltaPago] = useState(() => (parametrosIniciales.get('pro') === 'ok' ? 'esperando' : null))
  useEffect(() => {
    if (vueltaPago === 'esperando' && plan.pagando) setVueltaPago('ok')
  }, [vueltaPago, plan.pagando])
  useEffect(() => {
    if (vueltaPago !== 'ok') return
    const t = setTimeout(() => setVueltaPago(null), 8000)
    return () => clearTimeout(t)
  }, [vueltaPago])
  const propias = tablas.tableros.filter((t) => t.soyPropietario).length
  const nuevaTabla = () =>
    !plan.esPro && propias >= LIMITES.tablas
      ? abrirPro(`Con el plan gratis puedes tener ${LIMITES.tablas} tabla compartida propia. Hazte Pro para crear todas las que quieras.`)
      : setModalTabla({ tipo: 'nueva' })
  const [modalTabla, setModalTabla] = useState(null) // null | { tipo: 'nueva' | 'renombrar' | 'compartir' | 'eliminar' | 'salir', tablero? }
  const tableroActual = vistaElegida.startsWith('t:') ? tablas.tableros.find((t) => `t:${t.id}` === vistaElegida) : null
  const vista =
    vistaElegida === 'usuarios' && !owner
      ? 'resumen' // solo el owner ve Usuarios
      : vistaElegida.startsWith('t:') && !tableroActual
        ? 'tablero' // la tabla ya no existe o te han quitado de ella
        : vistaElegida
  const enTablero = vista === 'tablero' || Boolean(tableroActual)

  // Avisos de mensajes nuevos del chat, en cualquier apartado
  const [avisosChat, setAvisosChat] = useState([])
  const abrirChat = (tableroId) => {
    setVista(`t:${tableroId}`)
    setChatAbierto(tableroId)
    setAvisosChat((as) => as.filter((a) => a.tablero.id !== tableroId))
  }
  const quitarAvisoChat = useCallback((id) => setAvisosChat((as) => as.filter((a) => a.id !== id)), [])
  useAvisosChat({
    usuarioId: usuario.id,
    tableros: tablas.tableros,
    chatVisible: tableroActual && chatAbierto === tableroActual.id ? chatAbierto : null,
    preferencias: preferenciasDe(usuario),
    onAviso: (aviso) => setAvisosChat((as) => [...as.filter((a) => a.tablero.id !== aviso.tablero.id), aviso].slice(-3)),
    onAbrir: abrirChat,
  })
  const personales = proyectos.filter((p) => p.tablero_id === null)
  const delTablero = tableroActual ? proyectos.filter((p) => p.tablero_id === tableroActual.id) : personales
  const conteos = Object.fromEntries(tablas.tableros.map((t) => [t.id, proyectos.filter((p) => p.tablero_id === t.id).length]))
  const nuevo = (estado) => setPanel({ nuevo: true, estado, tablero_id: tableroActual?.id ?? null })
  // Nombre y color de las columnas: los de la tabla compartida o, en el tablero personal, los del perfil
  const columnasGuardadas = (tableroId) =>
    tableroId ? tablas.tableros.find((t) => t.id === tableroId)?.columnas : usuario.tema?.columnas
  const puedeEditarColumnas = !tableroActual || tableroActual.soyPropietario
  const guardarColumnas = async (columnas) => {
    if (tableroActual) return tablas.cambiarColumnas(tableroActual.id, columnas)
    const tema = { ...(usuario.tema ?? {}), columnas }
    await actualizarPerfil(usuario.id, { tema })
    onActualizarUsuario({ tema })
  }
  // Forma de ver cada tablero: la elige cada usuario para sí mismo, también en las tablas compartidas
  const cambiarVistaTablero = (v) => {
    const tema = conVista(usuario.tema, tableroActual?.id, v)
    onActualizarUsuario({ tema })
    actualizarPerfil(usuario.id, { tema }).catch(() => {}) // si falla, vale hasta recargar
  }
  // Al terminar la última tarea pendiente de un tablero, Pósit lo celebra
  const [celebra, setCelebra] = useState(null) // null | { id, tablero }
  const finCelebra = useCallback(() => setCelebra(null), [])
  const celebrarSiEsLaUltima = (id, estado) => {
    const tarea = proyectos.find((p) => p.id === id)
    if (estado !== 'hecho' || !tarea || tarea.estado === 'hecho') return
    const quedan = proyectos.some((p) => p.tablero_id === tarea.tablero_id && p.id !== id && p.estado !== 'hecho')
    if (!quedan) setCelebra({ id: Date.now(), tablero: tablas.tableros.find((t) => t.id === tarea.tablero_id)?.nombre })
  }
  const [busqueda, setBusqueda] = useState('')
  const [panel, setPanel] = useState(null) // null | { id } | { nuevo: true, estado?, fecha?, tablero_id? }
  const [aBorrar, setABorrar] = useState(null)
  // Integraciones: crean proyectos solos a partir de Classroom y Moodle
  const listo = !cargando && proyectosLocales === 0
  const classroom = useIntegracion('classroom', importar, listo, actualizarFechas, marcarEntregadas)
  const moodle = useIntegracion('moodle', importar, listo, actualizarFechas)
  const github = useIntegracion('github', importar, listo, actualizarFechas) // solo para crear repositorios
  const integraciones = [classroom, moodle, github]
  const [configIntegracion, setConfigIntegracion] = useState(null) // null | 'classroom' | 'moodle'
  const integracionAbierta = integraciones.find((i) => i.clave === configIntegracion)
  const aviso = integraciones.find((i) => i.aviso)?.aviso
  const buscador = useRef(null)
  const buscadorMovil = useRef(null)
  const abierto = panel?.id ? proyectos.find((p) => p.id === panel.id) : null
  const cerrarPanel = () => setPanel(null)

  // Ctrl/⌘ + K enfoca el buscador
  useEffect(() => {
    const atajo = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        buscador.current?.focus()
      }
    }
    window.addEventListener('keydown', atajo)
    return () => window.removeEventListener('keydown', atajo)
  }, [])

  const nombreCorto = usuario.nombre.split(' ')[0]

  return (
    <div className="flex h-screen bg-base-200 text-base-content">
      <Sidebar vista={vista} onVista={setVista} usuario={usuario} onSalir={onSalir} totalProyectos={personales.length}
        novedades={novedadVista < ULTIMA_NOVEDAD}
        integraciones={integraciones}
        onIntegracion={setConfigIntegracion}
        owner={owner}
        tablas={tablas}
        conteos={conteos}
        onNuevaTabla={nuevaTabla}
        plan={plan}
        onPro={abrirPro}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center gap-3 h-16 px-4 md:px-6 border-b border-base-300 bg-base-100 shrink-0">
          <h1 className="text-lg font-semibold flex-1 truncate">
            {vista === 'resumen' ? `Hola, ${nombreCorto}` : vista === 'configuracion' ? 'Configuración' : vista === 'novedades' ? 'Novedades' : vista === 'calendario' ? 'Calendario' : vista === 'usuarios' ? 'Usuarios' : tableroActual ? tableroActual.nombre : 'Tablero de proyectos'}
          </h1>
          {(vista === 'resumen' || enTablero) && (
            /* Pósit sentado en el borde de la barra, con las piernas colgando */
            <div className="posit-rincon pointer-events-none relative z-10 w-18 shrink-0 self-stretch">
              <Posit gesto="sentado" suelo={false} className="absolute left-0 top-full w-18" />
            </div>
          )}
          <button className="btn btn-primary hidden md:inline-flex h-10" onClick={() => nuevo()}>
            <IconoMas className="size-4" />
            <span className="hidden sm:inline">Nuevo proyecto</span>
          </button>
          <label className="input hidden md:flex w-72 bg-base-100">
            <IconoBuscar className="size-4 opacity-50" />
            <input
              ref={buscador}
              placeholder="Buscar proyectos..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value)
                if (!enTablero) setVista('tablero')
              }}
            />
            <kbd className="kbd kbd-xs">Ctrl K</kbd>
          </label>
        </header>

        <main className="flex-1 overflow-auto pb-16 md:pb-0">
          {error && (
            <div role="alert" className="alert alert-error alert-soft m-4 md:mx-8 text-sm">
              <span className="flex-1">{error}</span>
              <button className="btn btn-xs btn-ghost" onClick={limpiarError}>Cerrar</button>
            </div>
          )}

          <InvitacionesRecibidas
            invitaciones={tablas.invitaciones}
            onAceptar={async (inv) => setVista(`t:${await tablas.aceptar(inv.id)}`)}
            onRechazar={(inv) => tablas.rechazar(inv.id)}
          />

          {!cargando && proyectosLocales > 0 && (
            <div className="alert m-4 md:mx-8 bg-base-100 border-base-300 text-sm flex flex-wrap">
              <span className="flex-1 min-w-60">
                Hay <strong>{proyectosLocales} proyectos</strong> guardados solo en este navegador (de la versión
                anterior). ¿Quieres subirlos a tu cuenta para verlos en cualquier dispositivo?
              </span>
              <div className="flex gap-2">
                <button className="btn btn-sm btn-ghost" disabled={migrando} onClick={descartarLocales}>
                  No, ignorar
                </button>
                <button
                  className="btn btn-sm btn-primary"
                  disabled={migrando}
                  onClick={async () => {
                    setMigrando(true)
                    await migrarLocales()
                    setMigrando(false)
                  }}
                >
                  {migrando && <span className="loading loading-spinner loading-xs" />}
                  Subir a mi cuenta
                </button>
              </div>
            </div>
          )}

          {cargando ? (
            <div className="grid place-items-center py-24">
              <PositCargando />
            </div>
          ) : vista === 'usuarios' ? (
            <Usuarios usuario={usuario} />
          ) : vista === 'novedades' ? (
            <Novedades vistaAntes={vistaAntes} />
          ) : vista === 'calendario' ? (
            <Calendario
              proyectos={proyectos}
              tableros={tablas.tableros}
              columnasDeTabla={(id) => columnasDe(columnasGuardadas(id))}
              onAbrir={(id) => setPanel({ id })}
              onNueva={(fecha, tablero_id) => setPanel({ nuevo: true, fecha, tablero_id })}
              onCambiarFecha={(id, fecha) => editar(id, { fecha })}
            />
          ) : vista === 'configuracion' ? (
            <Configuracion usuario={usuario} onActualizarUsuario={onActualizarUsuario} integraciones={integraciones} onIntegracion={setConfigIntegracion} plan={plan} onPro={abrirPro} />
          ) : vista === 'resumen' ? (
            <Resumen proyectos={personales} todos={proyectos} cambios={cambios} tableros={tablas.tableros} usuarioId={usuario.id} preferencias={preferenciasDe(usuario)} onAbrir={(id) => setPanel({ id })} onIrTablero={() => setVista('tablero')} onConfigurar={() => setVista('configuracion')} />
          ) : (
            <>
              {tableroActual && (
                <CabeceraTabla
                  tablero={tableroActual}
                  extra={
                    <ChatDeTabla key={tableroActual.id} tablero={tableroActual} usuarioId={usuario.id}
                      plan={plan}
                      onPro={abrirPro}
                      abierto={chatAbierto === tableroActual.id}
                      onAbrir={() => setChatAbierto(tableroActual.id)}
                      onCerrar={() => setChatAbierto(null)} />
                  }
                  onCompartir={() => setModalTabla({ tipo: 'compartir', tablero: tableroActual })}
                  onRenombrar={() => setModalTabla({ tipo: 'renombrar', tablero: tableroActual })}
                  onEliminar={() => setModalTabla({ tipo: 'eliminar', tablero: tableroActual })}
                  onSalir={() => setModalTabla({ tipo: 'salir', tablero: tableroActual })}
                />
              )}
              <Tablero
                key={vista}
                vista={vistaDe(usuario.tema, tableroActual?.id)}
                onVista={cambiarVistaTablero}
                fotoDe={fotoDe}
                proyectos={delTablero}
                columnas={columnasDe(columnasGuardadas(tableroActual?.id))}
                onEditarColumnas={puedeEditarColumnas ? () => setModalTabla({ tipo: 'columnas', tablero: tableroActual }) : undefined}
                busqueda={busqueda}
                onBusqueda={setBusqueda}
                buscadorMovil={buscadorMovil}
                onMover={(id, estado) => {
                  celebrarSiEsLaUltima(id, estado)
                  moverA(id, estado)
                }}
                onAbrir={(id) => setPanel({ id })}
                onNuevo={nuevo}
                onEditar={(p) => setPanel({ id: p.id })}
                onBorrar={setABorrar}
              />
            </>
          )}
        </main>
      </div>

      <BarraMovil
        vista={vista}
        onVista={setVista}
        onNuevo={() => nuevo()}
        onBuscar={() => {
          if (!enTablero) setVista('tablero')
          setTimeout(() => buscadorMovil.current?.focus(), 50)
        }}
        usuario={usuario}
        onSalir={onSalir}
        integraciones={integraciones}
        onIntegracion={setConfigIntegracion}
        owner={owner}
        tablas={tablas}
        conteos={conteos}
        onNuevaTabla={nuevaTabla}
      />

      {celebra && <TodoHecho key={celebra.id} tablero={celebra.tablero} onFin={finCelebra} />}

      {modalTabla?.tipo === 'columnas' && (
        <ModalColumnas
          inicial={columnasGuardadas(tableroActual?.id)}
          compartida={Boolean(tableroActual)}
          onGuardar={guardarColumnas}
          onCerrar={() => setModalTabla(null)}
        />
      )}
      {(modalTabla?.tipo === 'nueva' || modalTabla?.tipo === 'renombrar') && (
        <ModalNombreTabla
          titulo={modalTabla.tipo === 'nueva' ? 'Nueva tabla compartida' : 'Cambiar nombre de la tabla'}
          boton={modalTabla.tipo === 'nueva' ? 'Crear tabla' : 'Guardar'}
          inicial={modalTabla.tablero?.nombre}
          onGuardar={async (nombre) => {
            if (modalTabla.tipo === 'renombrar') return tablas.renombrar(modalTabla.tablero.id, nombre)
            const id = await tablas.crear(nombre)
            setVista(`t:${id}`)
          }}
          onPro={abrirPro}
          onCerrar={() => setModalTabla(null)}
        />
      )}
      {modalTabla?.tipo === 'compartir' && (
        <ModalCompartir
          tablero={tablas.tableros.find((t) => t.id === modalTabla.tablero.id) ?? modalTabla.tablero}
          usuarioId={usuario.id}
          api={tablas}
          esPro={plan.esPro}
          onPro={abrirPro}
          onCerrar={() => setModalTabla(null)}
        />
      )}
      {(modalTabla?.tipo === 'eliminar' || modalTabla?.tipo === 'salir') && (
        <ModalConfirmarTabla
          tablero={modalTabla.tablero}
          tipo={modalTabla.tipo}
          onConfirmar={async () => {
            await (modalTabla.tipo === 'eliminar' ? tablas.eliminar : tablas.salir)(modalTabla.tablero.id)
            setVista('tablero')
          }}
          onCerrar={() => setModalTabla(null)}
        />
      )}

      {(abierto || panel?.nuevo) && (
        <Modal ancho="max-w-6xl" clase="h-[90vh] max-h-[90vh] overflow-hidden" onCerrar={cerrarPanel}>
          <ProyectoPanel
            key={abierto?.id ?? 'nuevo'}
            fotoDe={fotoDe}
            proyecto={abierto}
            estadoInicial={panel.estado}
            fechaInicial={panel.fecha}
            clave={abierto && clave(abierto)}
            usuario={usuario}
            asignaturas={listarAsignaturas(proyectos).map((a) => a.nombre)}
            personas={tablas.tableros.find((t) => t.id === (abierto ? abierto.tablero_id : panel.tablero_id))?.personas}
            columnas={columnasDe(columnasGuardadas(abierto ? abierto.tablero_id : panel.tablero_id))}
            classroomConectado={classroom.conectado}
            githubConectado={github.conectado}
            onConectarGithub={() => setConfigIntegracion('github')}
            onCrear={(datos) => {
              guardar({ ...datos, tablero_id: panel.tablero_id ?? null })
              cerrarPanel()
            }}
            onActualizar={(campos) => {
              celebrarSiEsLaUltima(abierto.id, campos.estado)
              editar(abierto.id, campos)
            }}
            onBorrar={() => setABorrar(abierto)}
            onComentar={(texto) => comentar(abierto.id, texto)}
            onBorrarComentario={(cid) => borrarComentario(abierto.id, cid)}
            onCerrar={cerrarPanel}
          />
        </Modal>
      )}

      {integracionAbierta && (
        <Modal ancho="max-w-xl" onCerrar={() => setConfigIntegracion(null)}>
          <IntegracionConfig
            key={integracionAbierta.clave}
            integracion={integracionAbierta}
            onCerrar={() => setConfigIntegracion(null)}
          />
        </Modal>
      )}

      {modalPro && <ModalPro motivo={modalPro.motivo} plan={plan} onCerrar={() => setModalPro(null)} />}

      {vueltaPago && (
        <div className="toast toast-center md:toast-end bottom-20 md:bottom-4 z-[1000]">
          <div role="status" className={`alert border-0 text-sm shadow-lg ${vueltaPago === 'ok' ? 'alert-success' : 'bg-neutral text-neutral-content'}`}>
            {vueltaPago === 'ok' ? (
              '¡Ya eres Pro! Gracias por apoyar Sarflow.'
            ) : (
              <>
                <span className="loading loading-spinner loading-xs" /> Confirmando el pago…
                <button className="btn btn-xs btn-ghost" onClick={() => setVueltaPago(null)}>Cerrar</button>
              </>
            )}
          </div>
        </div>
      )}

      <AvisosChat avisos={avisosChat} onAbrir={(a) => abrirChat(a.tablero.id)} onQuitar={quitarAvisoChat} />

      {aviso && (
        <div className="toast toast-center md:toast-end bottom-20 md:bottom-4 z-[1000]">
          <div className="alert bg-neutral text-neutral-content border-0 text-sm shadow-lg">{aviso}</div>
        </div>
      )}

      {aBorrar && (
        <Modal ancho="max-w-md" onCerrar={() => setABorrar(null)}>
          <div className="p-6">
            <h3 className="text-base font-semibold">Eliminar proyecto</h3>
            <p className="mt-2 text-sm text-base-content/70">
              ¿Seguro que quieres eliminar <strong className="text-base-content">{aBorrar.titulo}</strong>? Esta acción no
              se puede deshacer.
            </p>
          </div>
          <div className="flex justify-end gap-2 px-6 py-4 border-t border-base-300 bg-base-200/50">
            <button className="btn btn-sm btn-ghost" onClick={() => setABorrar(null)}>Cancelar</button>
            <button
              className="btn btn-sm btn-error"
              onClick={() => {
                borrar(aBorrar.id)
                if (panel?.id === aBorrar.id) cerrarPanel()
                setABorrar(null)
              }}
            >
              Eliminar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
