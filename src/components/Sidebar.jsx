import { useState } from 'react'
import Avatar from './Avatar'
import { InsigniaPro } from './Pro'
import Posit from './Posit'
import { PRECIOS } from '../plan'
import { IconoCerrar, IconoAjustes, IconoCalendario, IconoCasa, IconoPosit, IconoMas, IconoNovedades, IconoSalir, IconoTablero, IconoUsuarios } from './Iconos'
import { IconoTabla } from './TablasCompartidas'

const SECCIONES = [
  {
    titulo: 'General',
    items: [
      { id: 'resumen', label: 'Resumen', Icono: IconoCasa },
      { id: 'calendario', label: 'Calendario', Icono: IconoCalendario },
      { id: 'novedades', label: 'Novedades', Icono: IconoNovedades },
    ],
  },
  { titulo: 'Proyectos', items: [{ id: 'tablero', label: 'Tablero', Icono: IconoTablero }] },
]

export default function Sidebar({ vista, onVista, usuario, onSalir, totalProyectos, novedades, integraciones, onIntegracion, owner, tablas, conteos, onNuevaTabla, plan, onPro }) {
  return (
    <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-base-300 bg-base-100">
      <div className="flex items-center gap-3 h-16 px-5">
        <IconoPosit className="size-8 shrink-0" />
        <div className="hidden md:block leading-tight">
          <p className="text-[15px] font-bold tracking-tight">Sarflow</p>
          <p className="text-xs text-base-content/60">by Sergio Alonso</p>
        </div>
      </div>

      {/* Sin barra visible: si no cabe (muchas tablas), se sigue desplazando con la rueda o el dedo */}
      <nav className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-2 md:px-3 py-2 space-y-3.5">
        {SECCIONES.map((s) => (
          <div key={s.titulo}>
            <p className="hidden md:block px-3 mb-1 text-xs text-base-content/60">{s.titulo}</p>
            <ul className="space-y-0.5">
              {s.items.map(({ id, label, Icono }) => {
                const activo = vista === id
                return (
                  <li key={id}>
                    <button
                      onClick={() => onVista(id)}
                      title={label}
                      className={`w-full flex items-center justify-center md:justify-start gap-3 rounded-lg px-3 py-1.5 text-sm transition ${
                        activo ? 'bg-base-200 font-medium' : 'text-base-content/80 hover:bg-base-200/60'
                      }`}
                    >
                      <Icono className="size-[18px] shrink-0" />
                      <span className="hidden md:inline flex-1 text-left">{label}</span>
                      {id === 'tablero' && (
                        <span className="hidden md:inline text-xs text-base-content/50">{totalProyectos}</span>
                      )}
                      {id === 'novedades' && novedades && <span className="size-2 rounded-full bg-info" title="Hay novedades" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}

        {tablas.disponible && (
          <div>
            <div className="flex items-center justify-between px-3 mb-1.5">
              <p className="text-xs text-base-content/60">Tablas compartidas</p>
              <button
                onClick={onNuevaTabla}
                className="btn btn-ghost btn-xs btn-square -mr-1.5"
                title="Nueva tabla compartida"
                aria-label="Nueva tabla compartida"
              >
                <IconoMas className="size-3.5" />
              </button>
            </div>
            <ul className="space-y-0.5">
              {tablas.tableros.map((t) => {
                const activo = vista === `t:${t.id}`
                return (
                  <li key={t.id}>
                    <button
                      onClick={() => onVista(`t:${t.id}`)}
                      title={t.nombre}
                      className={`w-full flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition ${
                        activo ? 'bg-base-200 font-medium' : 'text-base-content/80 hover:bg-base-200/60'
                      }`}
                    >
                      <IconoTabla nombre={t.nombre} foto={t.foto} />
                      <span className="flex-1 min-w-0 truncate text-left">{t.nombre}</span>
                      <span className="flex items-center gap-1 text-xs text-base-content/50" title={`${t.miembros} miembros`}>
                        {conteos[t.id] ?? 0}
                      </span>
                    </button>
                  </li>
                )
              })}
              {tablas.tableros.length === 0 && (
                <li>
                  <button
                    onClick={onNuevaTabla}
                    className="w-full flex items-center gap-3 rounded-lg border border-dashed border-base-300 px-3 py-1.5 text-sm text-base-content/50 hover:bg-base-200/60 hover:text-base-content transition"
                  >
                    <IconoMas className="size-[18px] shrink-0" />
                    <span className="flex-1 text-left">Crear tabla compartida</span>
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}

        <div>
          <p className="px-3 mb-1 text-xs text-base-content/60">Integraciones</p>
          {integraciones.map(({ clave, info: { corto, Icono }, estadoTexto }) => (
            <button
              key={clave}
              onClick={() => onIntegracion(clave)}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-base-content/80 hover:bg-base-200/60 transition"
            >
              <Icono className="size-[18px] shrink-0" />
              <span className="flex-1 text-left">{corto}</span>
              <span title={estadoTexto} className={`size-2 rounded-full ${estadoTexto === 'conectado' ? 'bg-success' : estadoTexto === 'error' ? 'bg-error' : 'bg-base-content/20'}`} />
            </button>
          ))}
        </div>

        <div>
          <p className="px-3 mb-1 text-xs text-base-content/60">Ajustes</p>
          {owner && (
            <button
              onClick={() => onVista('usuarios')}
              className={`w-full flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition ${
                vista === 'usuarios' ? 'bg-base-200 font-medium' : 'text-base-content/80 hover:bg-base-200/60'
              }`}
            >
              <IconoUsuarios className="size-[18px] shrink-0" />
              <span className="flex-1 text-left">Usuarios</span>
            </button>
          )}
          <button
            onClick={() => onVista('configuracion')}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition ${
              vista === 'configuracion' ? 'bg-base-200 font-medium' : 'text-base-content/80 hover:bg-base-200/60'
            }`}
          >
            <IconoAjustes className="size-[18px] shrink-0" />
            <span className="flex-1 text-left">Configuración</span>
          </button>
        </div>
      </nav>

      {/* Pósit se sienta en el borde de lo que haya abajo: el aviso de Pro o la línea del usuario */}
      <div className="relative">
        <div className="posit-rincon pointer-events-none absolute right-6 top-0 z-10">
          <Posit gesto="sentado" suelo={false} className="w-18" />
        </div>
        {plan && !plan.cargando && (!plan.esPro || FORZAR_AVISO) && <AvisoPro plan={plan} onPro={onPro} />}

        <div className="border-t border-base-300 p-3 md:px-4 flex items-center gap-3">
          <Avatar nombre={usuario.nombre} foto={usuario.foto} className="size-9 text-sm" />
          <div className="hidden md:block flex-1 min-w-0 leading-tight">
            <p className="text-sm truncate">{usuario.nombre}</p>
            <p className="text-xs text-base-content/60 truncate">{owner ? 'Owner' : usuario.email}</p>
          </div>
          <button
            onClick={onSalir}
            className="hidden md:grid btn btn-ghost btn-sm btn-square"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <IconoSalir className="size-[18px]" />
          </button>
        </div>
      </div>
    </aside>
  )
}

const OCULTO = 'sarflow-aviso-pro-oculto'
// Solo en desarrollo: ?avisoPro en la URL lo enseña aunque ya seas Pro (para ver cómo queda)
const FORZAR_AVISO = import.meta.env.DEV && new URLSearchParams(window.location.search).has('avisoPro')

/** Aviso de suscripción encima del usuario: compra directa del plan mensual con Stripe */
function AvisoPro({ plan, onPro }) {
  const [oculto, setOculto] = useState(() => sessionStorage.getItem(OCULTO) === '1')
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState('')

  if (oculto) return null

  const comprar = async () => {
    setError('')
    setAbriendo(true)
    try {
      await plan.pagar('mensual') // se va a la página de pago de Stripe
    } catch (err) {
      setError(err.message)
      setAbriendo(false)
    }
  }

  const cerrar = () => {
    sessionStorage.setItem(OCULTO, '1')
    setOculto(true)
  }

  return (
    <div className="mx-3 mb-3 rounded-box border border-primary/30 bg-primary/5 px-3 py-2">
      <div className="flex items-center gap-2">
        <InsigniaPro />
        <p className="flex-1 min-w-0 truncate text-sm font-semibold">Hazte Pro</p>
        <button onClick={cerrar} className="btn btn-ghost btn-xs btn-square -mr-1" title="Ocultar" aria-label="Ocultar aviso">
          <IconoCerrar className="size-3.5" />
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-error">{error}</p>}
      <button className="btn btn-primary btn-sm w-full mt-1.5" disabled={abriendo} onClick={comprar}>
        {abriendo && <span className="loading loading-spinner loading-xs" />}
        Suscribirme · {PRECIOS.mensual}/mes
      </button>
      <button className="mt-1 w-full text-center text-xs link link-hover text-base-content/60" onClick={() => onPro()}>
        Ver ventajas y plan anual
      </button>
    </div>
  )
}
