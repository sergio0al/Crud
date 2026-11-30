// Edge Function "stripe-webhook": Stripe la llama cuando cambia una suscripción (pago completado,
// renovación, impago, cancelación…) y aquí se apunta en la tabla "suscripciones".
// Solo acepta avisos firmados por Stripe (STRIPE_WEBHOOK_SECRET); es lo único que escribe esa tabla.
// Secretos: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRECIO_ANUAL (ver PUBLICAR.md).
// Se despliega SIN "Verify JWT" (quien llama es Stripe, no un usuario): la firma hace de control.
import { createClient } from 'npm:@supabase/supabase-js@2'
import Stripe from 'npm:stripe@17'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { httpClient: Stripe.createFetchHttpClient() })
const proveedorCripto = Stripe.createSubtleCryptoProvider()

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const fecha = (segundos?: number | null) => (segundos ? new Date(segundos * 1000).toISOString() : null)

// Copia el estado de una suscripción de Stripe a la tabla
async function guardar(sub: Stripe.Subscription) {
  const cliente = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
  // El usuario se identifica por los metadatos que pone stripe-checkout, o por su cliente de Stripe
  let userId = sub.metadata?.user_id
  if (!userId) {
    const { data } = await admin.from('suscripciones').select('user_id').eq('stripe_customer_id', cliente).maybeSingle()
    userId = data?.user_id
  }
  if (!userId) {
    console.warn('Suscripción sin usuario conocido', sub.id)
    return
  }
  const item = sub.items.data[0]
  const fin = (item as unknown as { current_period_end?: number })?.current_period_end
    ?? (sub as unknown as { current_period_end?: number }).current_period_end
  const { error } = await admin.from('suscripciones').upsert({
    user_id: userId,
    stripe_customer_id: cliente,
    stripe_subscription_id: sub.id,
    estado: sub.status,
    periodo: item?.price?.id === Deno.env.get('STRIPE_PRECIO_ANUAL') || item?.price?.recurring?.interval === 'year' ? 'anual' : 'mensual',
    fin_periodo: fecha(fin),
    cancela_al_final: Boolean(sub.cancel_at_period_end),
    actualizado: new Date().toISOString(),
  })
  if (error) throw new Error(error.message)
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
  const firma = req.headers.get('stripe-signature')
  const secreto = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!firma || !secreto) return new Response('Sin firma', { status: 400 })

  let evento: Stripe.Event
  try {
    evento = await stripe.webhooks.constructEventAsync(await req.text(), firma, secreto, undefined, proveedorCripto)
  } catch {
    return new Response('Firma no válida', { status: 400 })
  }

  try {
    switch (evento.type) {
      case 'checkout.session.completed': {
        const sesion = evento.data.object as Stripe.Checkout.Session
        if (sesion.mode === 'subscription' && sesion.subscription) {
          const id = typeof sesion.subscription === 'string' ? sesion.subscription : sesion.subscription.id
          await guardar(await stripe.subscriptions.retrieve(id))
        }
        break
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
      case 'customer.subscription.paused':
      case 'customer.subscription.resumed':
        // Se vuelve a pedir a Stripe para guardar siempre el estado más reciente (los avisos pueden llegar desordenados)
        await guardar(await stripe.subscriptions.retrieve((evento.data.object as Stripe.Subscription).id))
        break
    }
  } catch (err) {
    console.error(err)
    return new Response('Error al guardar', { status: 500 }) // Stripe lo reintentará
  }

  return new Response(JSON.stringify({ recibido: true }), { headers: { 'Content-Type': 'application/json' } })
})
