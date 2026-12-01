// Edge Function "stripe-checkout": abre la página de pago de Stripe o el portal para gestionar la suscripción.
// - accion "pagar"  { periodo: 'mensual' | 'anual' } → devuelve { url } de Stripe Checkout
// - accion "portal"                                 → devuelve { url } del portal de cliente (cambiar tarjeta, cancelar…)
// La clave secreta de Stripe solo existe aquí. El precio lo decide el servidor (no la app).
// Secretos: STRIPE_SECRET_KEY, STRIPE_PRECIO_MENSUAL, STRIPE_PRECIO_ANUAL, APP_URL (ver PUBLICAR.md).
// Se despliega CON "Verify JWT" (solo usuarios con sesión).
import { createClient } from 'npm:@supabase/supabase-js@2'
import Stripe from 'npm:stripe@17'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const responder = (datos: unknown, status = 200) =>
  new Response(JSON.stringify(datos), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const ACTIVOS = ['active', 'trialing', 'past_due']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder({ error: 'Método no permitido' }, 405)

  const claveStripe = Deno.env.get('STRIPE_SECRET_KEY')
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/+$/, '')
  if (!claveStripe || !appUrl) return responder({ error: 'Los pagos aún no están configurados' }, 503)
  const stripe = new Stripe(claveStripe, { httpClient: Stripe.createFetchHttpClient() })

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // ¿Quién llama?
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: quien, error: errQuien } = await admin.auth.getUser(token)
  if (errQuien || !quien?.user) return responder({ error: 'Sesión no válida' }, 401)
  const usuario = quien.user

  let cuerpo: { accion?: string; periodo?: string }
  try {
    cuerpo = await req.json()
  } catch {
    return responder({ error: 'Petición no válida' }, 400)
  }

  const { data: sus } = await admin.from('suscripciones').select('*').eq('user_id', usuario.id).maybeSingle()

  try {
    if (cuerpo.accion === 'portal') {
      if (!sus?.stripe_customer_id) return responder({ error: 'Aún no tienes ninguna suscripción' }, 400)
      const sesion = await stripe.billingPortal.sessions.create({
        customer: sus.stripe_customer_id,
        return_url: `${appUrl}/?vista=configuracion`,
      })
      return responder({ url: sesion.url })
    }

    if (cuerpo.accion === 'pagar') {
      const precio = cuerpo.periodo === 'anual' ? Deno.env.get('STRIPE_PRECIO_ANUAL') : Deno.env.get('STRIPE_PRECIO_MENSUAL')
      if (!precio) return responder({ error: 'Ese plan no está disponible' }, 400)
      if (sus && ACTIVOS.includes(sus.estado)) return responder({ error: 'Ya eres Pro. Gestiona tu suscripción desde Configuración.' }, 400)

      // Un cliente de Stripe por usuario (se reutiliza si ya pagó antes)
      let cliente = sus?.stripe_customer_id as string | undefined
      if (!cliente) {
        const nuevo = await stripe.customers.create({ email: usuario.email, metadata: { user_id: usuario.id } })
        cliente = nuevo.id
        await admin.from('suscripciones').upsert({ user_id: usuario.id, stripe_customer_id: cliente, actualizado: new Date().toISOString() })
      }

      const sesion = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer: cliente,
        client_reference_id: usuario.id,
        line_items: [{ price: precio, quantity: 1 }],
        subscription_data: { metadata: { user_id: usuario.id } },
        allow_promotion_codes: true,
        locale: 'es',
        success_url: `${appUrl}/?pro=ok`,
        cancel_url: `${appUrl}/?vista=configuracion`,
        // Las cuentas nuevas de Stripe traen "Managed Payments" activado, que pide un código fiscal en el producto.
        // Se cobra de forma normal (el IVA lo declaras tú). La versión 17 del SDK aún no tiene este campo.
        managed_payments: { enabled: false },
      } as Stripe.Checkout.SessionCreateParams)
      return responder({ url: sesion.url })
    }
  } catch (err) {
    console.error(err)
    // En modo de prueba se enseña el motivo de Stripe para poder arreglarlo; en real, un mensaje genérico
    const detalle = claveStripe.startsWith('sk_test_') && err instanceof Error ? ` (${err.message})` : ''
    return responder({ error: `No se pudo conectar con Stripe. Inténtalo de nuevo en un momento.${detalle}` }, 502)
  }

  return responder({ error: 'Acción no válida' }, 400)
})
