import { useState } from 'react'
import Modal from './Modal'
import { IconoCerrar, IconoCheck } from './Iconos'
import { PRECIOS, VENTAJAS_PRO } from '../plan'

/** Etiqueta "Pro" pequeña para lo que solo tiene el plan Pro */
export function InsigniaPro({ className = '' }) {
  return <span className={`badge badge-xs badge-primary font-semibold tracking-wide ${className}`}>PRO</span>
}

/** Botones de pago mensual / anual (con su error y estado de carga) */
function ElegirPago({ plan }) {
  const [periodo, setPeriodo] = useState('anual')
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState('')

  const pagar = async () => {
    setError('')
    setAbriendo(true)
    try {
      await plan.pagar(periodo) // se va a la página de Stripe
    } catch (err) {
      setError(err.message)
      setAbriendo(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pago">
        {[
          { valor: 'mensual', titulo: 'Mensual', precio: PRECIOS.mensual, nota: 'al mes' },
          { valor: 'anual', titulo: 'Anual', precio: PRECIOS.anual, nota: 'al año · 2 meses gratis' },
        ].map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={periodo === o.valor}
            onClick={() => setPeriodo(o.valor)}
            className={`rounded-box border p-3 text-left transition ${
              periodo === o.valor ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-base-300 hover:bg-base-200/60'
            }`}
          >
            <span className="block text-xs text-base-content/60">{o.titulo}</span>
            <span className="block text-lg font-semibold">{o.precio}</span>
            <span className="block text-xs text-base-content/60">{o.nota}</span>
          </button>
        ))}
      </div>
      {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
      <button className="btn btn-primary w-full" disabled={abriendo} onClick={pagar}>
        {abriendo && <span className="loading loading-spinner loading-xs" />}
        Hazte Pro
      </button>
      <p className="text-[11px] leading-snug text-center text-base-content/50">
        Pago seguro con Stripe. IVA incluido. Se renueva solo y puedes cancelarlo cuando quieras desde Configuración.
        Al continuar aceptas los <a className="link" href="/terminos" target="_blank" rel="noreferrer">términos</a> y la{' '}
        <a className="link" href="/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>.
      </p>
    </div>
  )
}

function ListaVentajas() {
  return (
    <ul className="space-y-2.5">
      {VENTAJAS_PRO.map((v) => (
        <li key={v.titulo} className="flex gap-2.5">
          <span className="grid place-items-center size-5 shrink-0 rounded-full bg-primary text-primary-content mt-0.5">
            <IconoCheck className="size-3" />
          </span>
          <span className="text-sm">
            <span className="font-medium">{v.titulo}</span>
            <span className="block text-xs text-base-content/60">{v.texto}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Ventana "Hazte Pro": se abre al llegar a un límite del plan gratis o desde Configuración */
export function ModalPro({ motivo, plan, onCerrar }) {
  return (
    <Modal ancho="max-w-md" onCerrar={onCerrar}>
      <div className="flex items-start gap-3 px-6 pt-5">
        <div className="flex-1">
          <InsigniaPro />
          <h3 className="mt-1.5 text-lg font-semibold">Trazenda Pro</h3>
          {motivo && <p className="mt-1 text-sm text-base-content/70">{motivo}</p>}
        </div>
        <button className="btn btn-sm btn-square btn-ghost -mr-2" onClick={onCerrar} aria-label="Cerrar">
          <IconoCerrar className="size-4" />
        </button>
      </div>
      <div className="p-6 space-y-5">
        <ListaVentajas />
        <ElegirPago plan={plan} />
      </div>
    </Modal>
  )
}

const fechaLarga = (iso) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

/** Tarjeta "Tu plan" de Configuración */
export function PlanActual({ plan, onMejorar }) {
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState('')
  const s = plan.suscripcion

  const portal = async () => {
    setError('')
    setAbriendo(true)
    try {
      await plan.portal()
    } catch (err) {
      setError(err.message)
      setAbriendo(false)
    }
  }

  if (plan.owner)
    return <p className="text-sm">Eres el owner de la app: tienes todo lo de Pro sin pagar.</p>

  if (!plan.disponible)
    return <p className="text-sm text-base-content/60">El plan Pro aún no está activado en el servidor (falta ejecutar <code>supabase/pro.sql</code>).</p>

  if (plan.pagando)
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <InsigniaPro />
          <span className="text-sm font-medium">Trazenda Pro · {s.periodo === 'anual' ? `${PRECIOS.anual} al año` : `${PRECIOS.mensual} al mes`}</span>
        </div>
        {s.estado === 'past_due' && (
          <div role="alert" className="alert alert-warning alert-soft py-2 text-sm">No se pudo cobrar la última renovación. Revisa tu tarjeta para no perder Pro.</div>
        )}
        {s.fin_periodo && (
          <p className="text-sm text-base-content/70">
            {s.cancela_al_final ? `Cancelado: sigues siendo Pro hasta el ${fechaLarga(s.fin_periodo)}.` : `Se renueva el ${fechaLarga(s.fin_periodo)}.`}
          </p>
        )}
        {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
        <button className="btn btn-sm" disabled={abriendo} onClick={portal}>
          {abriendo && <span className="loading loading-spinner loading-xs" />}
          Gestionar suscripción
        </button>
        <p className="text-xs text-base-content/50">Cambiar de tarjeta, descargar facturas o cancelar (en la web de Stripe).</p>
      </div>
    )

  return (
    <div className="space-y-4">
      <p className="text-sm">
        Tienes el <strong>plan gratis</strong>. Pro cuesta {PRECIOS.mensual} al mes o {PRECIOS.anual} al año.
      </p>
      <ListaVentajas />
      {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary btn-sm" onClick={onMejorar}>Ver Pro</button>
        {/* Quien fue Pro antes puede seguir viendo sus facturas */}
        {s && s.estado !== 'sin_suscripcion' && (
          <button className="btn btn-ghost btn-sm" disabled={abriendo} onClick={portal}>Ver mis facturas</button>
        )}
      </div>
    </div>
  )
}
