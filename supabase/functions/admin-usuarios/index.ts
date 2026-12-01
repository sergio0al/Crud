// Edge Function "admin-usuarios": solo el owner puede crear, eliminar o cambiar la contraseña de usuarios,
// ver quién es Pro y quitarle el Pro a alguien (cancela su suscripción en Stripe).
// La clave de servicio (SUPABASE_SERVICE_ROLE_KEY) y la de Stripe solo existen aquí, en el servidor de Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2'
import Stripe from 'npm:stripe@17'

const ACTIVOS = ['active', 'trialing', 'past_due']

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const responder = (datos: unknown, status = 200) =>
  new Response(JSON.stringify(datos), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder({ error: 'Método no permitido' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // ¿Quién llama? Debe ser el owner
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: quien, error: errQuien } = await admin.auth.getUser(token)
  if (errQuien || !quien?.user) return responder({ error: 'Sesión no válida' }, 401)
  const { data: perfil } = await admin.from('perfiles').select('rol').eq('id', quien.user.id).single()
  if (perfil?.rol !== 'owner') return responder({ error: 'Solo el owner puede gestionar usuarios' }, 403)

  let cuerpo: Record<string, string>
  try {
    cuerpo = await req.json()
  } catch {
    return responder({ error: 'Petición no válida' }, 400)
  }
  const { accion } = cuerpo

  if (accion === 'crear') {
    const nombre = (cuerpo.nombre ?? '').trim()
    const email = (cuerpo.email ?? '').trim().toLowerCase()
    const password = cuerpo.password ?? ''
    if (!nombre) return responder({ error: 'El nombre es obligatorio' }, 400)
    if (!/^\S+@\S+\.\S+$/.test(email)) return responder({ error: 'El correo no es válido' }, 400)
    if (password.length < 10) return responder({ error: 'La contraseña debe tener al menos 10 caracteres' }, 400)
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nombre },
      // Marca que solo puede poner el servidor (app_metadata no se puede tocar desde signUp):
      // el trigger crear_perfil rechaza cualquier cuenta nueva que no la tenga
      app_metadata: { creado_por_owner: true },
    })
    if (error) {
      const yaExiste = /already|registered|exists/i.test(error.message)
      return responder({ error: yaExiste ? 'Ya existe una cuenta con ese correo' : error.message }, 400)
    }
    return responder({ id: data.user.id, email })
  }

  if (accion === 'password') {
    if ((cuerpo.password ?? '').length < 10)
      return responder({ error: 'La contraseña debe tener al menos 10 caracteres' }, 400)
    const { error } = await admin.auth.admin.updateUserById(cuerpo.id, { password: cuerpo.password })
    if (error) return responder({ error: error.message }, 400)
    return responder({ ok: true })
  }

  if (accion === 'eliminar') {
    const { data: objetivo } = await admin.from('perfiles').select('rol').eq('id', cuerpo.id).single()
    if (objetivo?.rol === 'owner') return responder({ error: 'No se puede eliminar al owner' }, 400)
    const { error } = await admin.auth.admin.deleteUser(cuerpo.id) // borra también sus proyectos (cascade)
    if (error) return responder({ error: error.message }, 400)
    return responder({ ok: true })
  }

  // Quién tiene Pro de pago (cada usuario solo puede leer su propia suscripción, así que lo pide el owner aquí)
  if (accion === 'planes') {
    const { data, error } = await admin.from('suscripciones').select('user_id, estado, periodo, fin_periodo, cancela_al_final')
    if (error) return responder({ error: error.message }, 400)
    const ahora = Date.now() - 24 * 60 * 60 * 1000
    const pro = (data ?? []).filter((s) => ACTIVOS.includes(s.estado) && (!s.fin_periodo || Date.parse(s.fin_periodo) > ahora))
    return responder({ planes: pro })
  }

  // Quitar el Pro: cancela ya la suscripción en Stripe (sin reembolso) y lo apunta en la tabla
  if (accion === 'quitar_pro') {
    const { data: objetivo } = await admin.from('perfiles').select('rol').eq('id', cuerpo.id).single()
    if (!objetivo) return responder({ error: 'No existe ese usuario' }, 404)
    if (objetivo.rol === 'owner') return responder({ error: 'El owner siempre es Pro' }, 400)
    const { data: sus } = await admin.from('suscripciones').select('stripe_subscription_id, estado').eq('user_id', cuerpo.id).maybeSingle()
    if (!sus || !ACTIVOS.includes(sus.estado)) return responder({ error: 'Este usuario no tiene Pro' }, 400)

    if (sus.stripe_subscription_id) {
      const claveStripe = Deno.env.get('STRIPE_SECRET_KEY')
      if (!claveStripe) return responder({ error: 'Los pagos no están configurados' }, 503)
      const stripe = new Stripe(claveStripe, { httpClient: Stripe.createFetchHttpClient() })
      try {
        await stripe.subscriptions.cancel(sus.stripe_subscription_id)
      } catch (err) {
        // Si en Stripe ya no existe o ya estaba cancelada, se sigue y se apunta igual
        const codigo = (err as { code?: string }).code
        if (codigo !== 'resource_missing') {
          console.error(err)
          return responder({ error: 'No se pudo cancelar la suscripción en Stripe. Inténtalo de nuevo.' }, 502)
        }
      }
    }
    const { error } = await admin
      .from('suscripciones')
      .update({ estado: 'canceled', cancela_al_final: false, actualizado: new Date().toISOString() })
      .eq('user_id', cuerpo.id)
    if (error) return responder({ error: error.message }, 400)
    return responder({ ok: true })
  }

  return responder({ error: 'Acción desconocida' }, 400)
})
