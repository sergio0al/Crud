// Plan gratis / Pro. Lo que manda es la base de datos (supabase/pro.sql): aquí solo se lee para
// enseñar el plan, bloquear botones de antemano y abrir el pago de Stripe.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

export const PRECIOS = { mensual: '2,99 €', anual: '29,99 €' }
export const LIMITES = { tablas: 1, miembros: 3 } // plan gratis: tablas compartidas propias y miembros por tabla

export const VENTAJAS_PRO = [
  { titulo: 'Tablas compartidas sin límite', texto: `Con el plan gratis, ${LIMITES.tablas} tabla propia de hasta ${LIMITES.miembros} personas.` },
  { titulo: 'Miembros sin límite', texto: 'Invita a toda la clase o a todo el equipo.' },
  { titulo: 'Chat en las tablas compartidas', texto: 'Lee y escribe mensajes al momento con los miembros que también sean Pro.' },
  { titulo: 'Foto en las tablas', texto: 'Reconoce cada tabla de un vistazo en el menú.' },
  { titulo: 'Temas a tu gusto', texto: 'Cualquier color principal y la forma de las esquinas.' },
]

const ACTIVOS = ['active', 'trialing', 'past_due']
const UN_DIA = 24 * 60 * 60 * 1000

/** Los errores de límite de la base de datos empiezan por "PRO:" */
export const esErrorPro = (mensaje) => typeof mensaje === 'string' && mensaje.startsWith('PRO:')
export const textoPro = (mensaje) => mensaje.replace(/^PRO:\s*/, '')

async function llamar(cuerpo) {
  const { data, error } = await supabase.functions.invoke('stripe-checkout', { body: cuerpo })
  if (error) {
    let mensaje = 'No se pudo abrir el pago. Inténtalo de nuevo.'
    try {
      mensaje = (await error.context.json()).error ?? mensaje
    } catch {
      /* sin cuerpo */
    }
    throw new Error(mensaje)
  }
  return data
}

/** Plan del usuario, al momento (si paga en otra pestaña o Stripe renueva, se actualiza solo) */
export function usePlan(usuario) {
  const [suscripcion, setSuscripcion] = useState(null)
  const [pagando, setPagando] = useState(false)
  const [disponible, setDisponible] = useState(true) // false si aún no se ejecutó pro.sql
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    const { data, error } = await supabase
      .from('suscripciones')
      .select('estado, periodo, fin_periodo, cancela_al_final')
      .eq('user_id', usuario.id)
      .maybeSingle()
    setDisponible(!error)
    setSuscripcion(error ? null : data)
    const fin = data?.fin_periodo ? Date.parse(data.fin_periodo) : null
    setPagando(Boolean(!error && data && ACTIVOS.includes(data.estado) && (!fin || fin > Date.now() - UN_DIA)))
    setCargando(false)
  }, [usuario.id])

  useEffect(() => {
    cargar()
    const canal = supabase
      .channel(`plan-${usuario.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'suscripciones', filter: `user_id=eq.${usuario.id}` }, cargar)
      .subscribe()
    return () => supabase.removeChannel(canal)
  }, [cargar, usuario.id])

  const owner = usuario.rol === 'owner'

  return {
    cargando,
    disponible,
    // Sin pro.sql la base de datos no pone límites, así que la app tampoco
    esPro: owner || pagando || !disponible,
    owner,
    pagando,
    suscripcion,
    recargar: cargar,
    /** Abre la página de pago de Stripe ('mensual' | 'anual') */
    pagar: async (periodo) => {
      const { url } = await llamar({ accion: 'pagar', periodo })
      window.location.assign(url)
    },
    /** Abre el portal de Stripe: cambiar tarjeta, ver facturas o cancelar */
    portal: async () => {
      const { url } = await llamar({ accion: 'portal' })
      window.location.assign(url)
    },
  }
}
