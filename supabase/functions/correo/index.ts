// Edge Function "correo": envía las notificaciones que esperan en la cola (correos_pendientes)
// desde el Gmail del owner, a través de su script de Google (el mismo de Classroom, acción "correo").
// - accion "enviar": la llama la tarea programada cada 2 minutos (con el secreto de correo_config).
//   Agrupa lo pendiente por persona y manda un solo correo a cada una.
// - accion "prueba": la llama un usuario desde Configuración para recibir un correo de prueba.
// Necesita que el owner tenga Classroom conectado con la versión del script que incluye doPost.
// Se despliega SIN "Verify JWT": la propia función comprueba el secreto o la sesión del usuario.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const responder = (datos: unknown, status = 200) =>
  new Response(JSON.stringify(datos), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const ESPERA_PRUEBA = 10 * 60000 // entre dos correos de prueba del mismo usuario

// Compara dos textos tardando lo mismo aunque difieran pronto (para el secreto de la tarea programada)
function iguales(a: string, b: string) {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  let diferencia = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diferencia |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diferencia === 0
}

// ---------- Secretos cifrados (AES-GCM con el secreto CLAVE_CIFRADO de las Edge Functions) ----------
// La misma clave en las funciones classroom, moodle, github y correo. Los valores guardados antes de
// activar el cifrado (sin el prefijo) se siguen leyendo tal cual.
const PREFIJO_CIFRADO = 'enc:v1:'
let claveCifrado: Promise<CryptoKey | null> | null = null
function obtenerClave() {
  claveCifrado ??= (async () => {
    const texto = Deno.env.get('CLAVE_CIFRADO')
    if (!texto) return null
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))
    return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt'])
  })()
  return claveCifrado
}
const deBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function descifrar(valor: string) {
  if (!valor.startsWith(PREFIJO_CIFRADO)) return valor
  const clave = await obtenerClave()
  if (!clave) throw new Error('Falta el secreto CLAVE_CIFRADO en la Edge Function "correo"')
  const [iv, datos] = valor.slice(PREFIJO_CIFRADO.length).split('.').map(deBase64)
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, clave, datos))
}

// Envía un correo con el script de Google del owner (sale de su Gmail con el nombre "Trazenda")
async function enviarCorreo(urlScript: string | null, para: { email: string; nombre: string }, asunto: string, html: string) {
  if (!urlScript) throw new Error('El owner no tiene conectado el script de Google (Classroom)')
  let datos: { enviado?: boolean; error?: string }
  let r: Response
  try {
    r = await fetch(urlScript, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion: 'correo', para: para.email, asunto, html, texto: asunto }),
    })
  } catch (err) {
    throw new Error(`No se pudo contactar con el script de Google: ${(err as Error).message}`)
  }
  const texto = await r.text()
  try {
    datos = JSON.parse(texto)
  } catch {
    // Google devolvió una página (falta autorizar, versión sin doPost…): se enseña qué dice para saber el motivo
    const titulo = texto.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim()
    const resumen = (titulo || texto.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 160)
    throw new Error(`El script de Google respondió ${r.status} sin datos: "${resumen}". ¿Has publicado la versión nueva del script y autorizado probarCorreo?`)
  }
  if (datos.error) throw new Error(datos.error)
  if (!datos.enviado) throw new Error('El script no confirmó el envío. Publica la versión nueva de Classroom.gs.')
}

// Plantilla sencilla: lista de avisos y botón para abrir la app
function plantilla(nombre: string, avisos: { titulo: string; texto: string }[], appUrl: string | null) {
  const filas = avisos
    .map(
      (a) => `<tr><td style="padding:12px 0;border-bottom:1px solid #e8e8e4">
        <div style="font-size:14px;font-weight:600;color:#1c1d1a">${escapar(a.titulo)}</div>
        <div style="font-size:13px;color:#5c5d58;margin-top:2px">${escapar(a.texto)}</div></td></tr>`,
    )
    .join('')
  const boton = appUrl
    ? `<p style="margin:24px 0 0"><a href="${escapar(appUrl)}" style="background:#1f3d2b;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;display:inline-block">Abrir Trazenda</a></p>`
    : ''
  return `<!doctype html><html><body style="margin:0;background:#f6f6f4;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border:1px solid #e8e8e4;border-radius:12px;padding:24px">
      <div style="font-size:18px;font-weight:700;color:#1c1d1a">Trazenda</div>
      <p style="font-size:14px;color:#1c1d1a;margin:16px 0 4px">Hola${nombre ? ` ${escapar(nombre)}` : ''}, tienes ${avisos.length === 1 ? 'una novedad' : `${avisos.length} novedades`}:</p>
      <table style="width:100%;border-collapse:collapse">${filas}</table>
      ${boton}
    </div>
    <p style="font-size:11px;color:#8a8b86;text-align:center;margin-top:16px">Puedes elegir qué avisos te llegan por correo en Trazenda → Configuración → Notificaciones.</p>
  </div></body></html>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder({ error: 'Método no permitido' }, 405)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  let cuerpo: Record<string, string>
  try {
    cuerpo = await req.json()
  } catch {
    return responder({ error: 'Petición no válida' }, 400)
  }

  // Script de Google del owner (de su conexión con Classroom)
  const urlScript = async () => {
    const { data: owner } = await admin.from('perfiles').select('id').eq('rol', 'owner').limit(1).maybeSingle()
    if (!owner) return null
    const { data } = await admin.from('classroom_privado').select('url').eq('user_id', owner.id).maybeSingle()
    return data?.url ? await descifrar(data.url as string) : null
  }

  const config = async (clave: string) =>
    ((await admin.from('correo_config').select('valor').eq('clave', clave).maybeSingle()).data?.valor as string | undefined) ?? null

  // Dirección de la app para el botón "Abrir Trazenda": la variable de entorno APP_URL manda;
  // si no está, la que guardó el owner con su correo de prueba
  const direccionApp = async () => Deno.env.get('APP_URL') || (await config('app_url'))

  // ---------- Correo de prueba para el usuario que lo pide ----------
  if (cuerpo.accion === 'prueba') {
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: quien, error } = await admin.auth.getUser(jwt)
    if (error || !quien?.user) return responder({ error: 'Sesión no válida' }, 401)
    const { data: perfil } = await admin.from('perfiles').select('email, nombre, rol').eq('id', quien.user.id).single()

    // Como mucho una prueba cada 10 minutos por persona (cada correo gasta del cupo diario del Gmail del owner)
    const { data: ultima } = await admin.from('correo_pruebas').select('ultima').eq('user_id', quien.user.id).maybeSingle()
    const espera = ultima ? Date.parse(ultima.ultima) + ESPERA_PRUEBA - Date.now() : 0
    if (espera > 0) return responder({ error: `Ya pediste un correo de prueba hace poco. Vuelve a probar en ${Math.ceil(espera / 60000)} min.` }, 429)
    await admin.from('correo_pruebas').upsert({ user_id: quien.user.id, ultima: new Date().toISOString() })

    // Solo el owner puede fijar la dirección de la app (si no hay APP_URL): si la pudiera cambiar cualquiera,
    // podría hacer que el botón de todos los correos llevara a otra web
    const app = String(cuerpo.app ?? '')
    if (perfil?.rol === 'owner' && !Deno.env.get('APP_URL') && /^https:\/\/[\w.-]+(:\d+)?$/.test(app))
      await admin.from('correo_config').upsert({ clave: 'app_url', valor: app })
    try {
      await enviarCorreo(
        await urlScript(),
        { email: perfil?.email ?? quien.user.email!, nombre: perfil?.nombre ?? '' },
        'Trazenda: correo de prueba',
        plantilla(perfil?.nombre ?? '', [{ titulo: 'Correo de prueba', texto: 'Si lees esto, las notificaciones por correo funcionan.' }], await direccionApp()),
      )
    } catch (err) {
      return responder({ error: (err as Error).message }, 400)
    }
    return responder({ enviado: true, email: perfil?.email ?? quien.user.email })
  }

  // ---------- Envío de la cola (tarea programada) ----------
  if (cuerpo.accion === 'enviar') {
    const secreto = await config('secreto')
    if (!secreto || !iguales(String(cuerpo.secreto ?? ''), secreto)) return responder({ error: 'No autorizado' }, 401)

    const { data: pendientes, error } = await admin
      .from('correos_pendientes')
      .select('id, destinatario, texto, intentos, proyectos(titulo)')
      .is('enviado_en', null)
      .lt('intentos', 3)
      .order('creado')
      .limit(500)
    if (error) return responder({ error: error.message }, 400)
    if (!pendientes?.length) return responder({ enviados: 0 })

    const porPersona = new Map<string, typeof pendientes>()
    for (const p of pendientes) porPersona.set(p.destinatario, [...(porPersona.get(p.destinatario) ?? []), p])

    const { data: perfiles } = await admin.from('perfiles').select('id, email, nombre').in('id', [...porPersona.keys()])
    const appUrl = await direccionApp()
    const script = await urlScript()
    let enviados = 0

    for (const [persona, avisos] of porPersona) {
      const perfil = perfiles?.find((x) => x.id === persona)
      const ids = avisos.map((a) => a.id)
      if (!perfil?.email) {
        await admin.from('correos_pendientes').update({ intentos: 3, error: 'Sin correo' }).in('id', ids)
        continue
      }
      const lista = avisos.map((a: any) => ({ titulo: a.proyectos?.titulo ?? 'Tarea', texto: a.texto }))
      const asunto = lista.length === 1 ? `Trazenda: ${lista[0].titulo}` : `Trazenda: ${lista.length} novedades`
      try {
        await enviarCorreo(script, { email: perfil.email, nombre: perfil.nombre ?? '' }, asunto, plantilla(perfil.nombre ?? '', lista, appUrl))
        await admin.from('correos_pendientes').update({ enviado_en: new Date().toISOString(), error: null }).in('id', ids)
        enviados++
      } catch (err) {
        // Se reintenta en la próxima vuelta (hasta 3 veces)
        for (const a of avisos)
          await admin.from('correos_pendientes').update({ intentos: a.intentos + 1, error: (err as Error).message.slice(0, 300) }).eq('id', a.id)
      }
    }
    return responder({ enviados })
  }

  return responder({ error: 'Acción desconocida' }, 400)
})
