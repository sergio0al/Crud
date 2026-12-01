// Autenticación con Supabase Auth. Cada usuario tiene un perfil (nombre, rol, tema, Classroom).
// Solo el owner crea, elimina o cambia contraseñas, a través de la Edge Function "admin-usuarios".
import { supabase } from './supabase'

export const esOwner = (usuario) => usuario?.rol === 'owner'

async function cargarPerfil(user) {
  const { data, error } = await supabase.from('perfiles').select('*').eq('id', user.id).single()
  if (error || !data) throw new Error('No se encontró el perfil de este usuario')
  return { ...data, email: data.email ?? user.email }
}

/** Usuario de la sesión actual (o null) */
export async function usuarioActual() {
  const { data } = await supabase.auth.getSession()
  if (!data.session) return null
  try {
    return await cargarPerfil(data.session.user)
  } catch {
    return null
  }
}

export async function iniciarSesion(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error) throw new Error(/invalid/i.test(error.message) ? 'Correo o contraseña incorrectos' : error.message)
  return cargarPerfil(data.user)
}

// ---------- Registro abierto y recuperación de contraseña (supabase/publicar.sql) ----------

export const LONGITUD_MINIMA = 10

/** Crea la cuenta. Con "Confirm email" activado, no hay sesión hasta confirmar el correo: devuelve null */
export async function registrarse({ nombre, email, password }) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { nombre: nombre.trim() }, emailRedirectTo: window.location.origin },
  })
  if (error) {
    if (/password/i.test(error.message)) throw new Error(`La contraseña debe tener al menos ${LONGITUD_MINIMA} caracteres y no ser demasiado común`)
    if (/rate|too many/i.test(error.message)) throw new Error('Demasiados intentos. Espera unos minutos y vuelve a probar.')
    if (/signups? not allowed|disabled/i.test(error.message)) throw new Error('El registro está cerrado ahora mismo.')
    throw new Error(error.message)
  }
  return data.session ? cargarPerfil(data.user) : null
}

/** Manda un correo con un enlace para poner una contraseña nueva */
export async function recuperarPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin })
  if (error && /rate|too many/i.test(error.message)) throw new Error('Demasiados intentos. Espera unos minutos y vuelve a probar.')
  // Cualquier otro error se calla: no se dice si el correo tiene cuenta o no
}

/** Cambia la contraseña del usuario con sesión (p. ej. al volver del enlace de recuperación) */
export async function cambiarMiPassword(password) {
  if (password.length < LONGITUD_MINIMA) throw new Error(`La contraseña debe tener al menos ${LONGITUD_MINIMA} caracteres`)
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(/same|different/i.test(error.message) ? 'La contraseña nueva tiene que ser distinta de la anterior' : error.message)
}

export async function cerrarSesion() {
  await supabase.auth.signOut()
}

export async function actualizarPerfil(id, campos) {
  const { error } = await supabase.from('perfiles').update(campos).eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------- Gestión de usuarios (solo owner) ----------

export async function listarUsuarios() {
  // Con foto; si aún no existe la columna (fotos.sql sin ejecutar), sin ella
  let { data, error } = await supabase.from('perfiles').select('id, email, nombre, rol, creado, foto').order('creado')
  if (error && /foto/.test(error.message)) ({ data, error } = await supabase.from('perfiles').select('id, email, nombre, rol, creado').order('creado'))
  if (error) throw new Error(error.message)
  return data
}

async function admin(cuerpo) {
  const { data, error } = await supabase.functions.invoke('admin-usuarios', { body: cuerpo })
  if (error) {
    // El mensaje real viene en el cuerpo de la respuesta
    let mensaje = error.message
    try {
      mensaje = (await error.context.json()).error ?? mensaje
    } catch {
      /* sin cuerpo */
    }
    throw new Error(mensaje)
  }
  return data
}

export const crearUsuario = ({ nombre, email, password }) => admin({ accion: 'crear', nombre, email, password })
export const cambiarPassword = (id, password) => admin({ accion: 'password', id, password })
export const eliminarUsuario = (id) => admin({ accion: 'eliminar', id })

/** { [user_id]: { estado, periodo, fin_periodo, cancela_al_final } } de quienes tienen Pro de pago */
export async function listarPlanes() {
  const { planes } = await admin({ accion: 'planes' })
  return Object.fromEntries(planes.map((p) => [p.user_id, p]))
}

/** Quita el Pro: cancela ya su suscripción en Stripe, sin reembolso */
export const quitarPro = (id) => admin({ accion: 'quitar_pro', id })

export const iniciales = (nombre = '') =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
