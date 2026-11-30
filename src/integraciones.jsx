// Integraciones que crean proyectos automáticamente: Google Classroom y Moodle.
//
// Seguridad: el enlace de cada usuario (con su token) se guarda SOLO en el servidor (tablas *_privado)
// y lo usa la Edge Function correspondiente. El navegador nunca lo recibe: solo pide las tareas nuevas.
import { supabase } from './supabase'
import { comprobadorEntregadas } from './entregas'
import { IconoClassroom, IconoGithub, IconoMoodle } from './components/Iconos'
// El script de Classroom va dentro de la app (como texto) para que cualquier usuario pueda copiarlo
import codigoClassroom from '../google-apps-script/Classroom.gs?raw'

// ---------- Clave del script de Classroom ----------
// La genera la app (cada navegador la suya) y la mete en el código que copia el usuario;
// al pegar la URL del script se le añade sola. Se guarda en el navegador para que coincidan
// aunque se cierre la ventana entre copiar el código y pegar la URL.
const CLAVE_TOKEN = 'classroom_token'
const LETRAS = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function tokenClassroom() {
  let token = localStorage.getItem(CLAVE_TOKEN)
  if (!token || !/^[a-zA-Z0-9]{24,}$/.test(token)) {
    const azar = crypto.getRandomValues(new Uint8Array(32))
    token = Array.from(azar, (n) => LETRAS[n % LETRAS.length]).join('')
    localStorage.setItem(CLAVE_TOKEN, token)
  }
  return token
}

/** El script listo para pegar: con la clave de este navegador en vez de la de ejemplo */
export const scriptClassroom = (token) => codigoClassroom.replace("const TOKEN = 'cambia-esta-clave';", `const TOKEN = '${token}';`)

const diasHasta = (iso) => Math.ceil((new Date(iso + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 86400000)
const fechaLegible = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

const descripcionDe = (lineas, texto) =>
  [lineas.filter(Boolean).join('\n'), texto].filter(Boolean).join('\n\n')

export const INTEGRACIONES = {
  classroom: {
    clave: 'classroom',
    nombre: 'Google Classroom',
    corto: 'Classroom',
    Icono: IconoClassroom,
    color: 'bg-success/10 text-success', // etiqueta en tarjetas y panel
    descripcion: 'Cada correo de “Nueva tarea” se convierte en un proyecto en Por hacer.',
    etiquetaUrl: 'URL del script (aplicación web)',
    placeholder: 'https://script.google.com/macros/s/.../exec',
    script: true, // la ventana enseña el código con "Copiar código"
    // Si la URL no trae la clave, se le añade la de este navegador (la que va en el código copiado)
    completarUrl: (url) => (!url || /[?&]token=/.test(url) ? url : `${url}${url.includes('?') ? '&' : '?'}token=${tokenClassroom()}`),
    validar: (url) =>
      !/^https:\/\/script\.google(usercontent)?\.com\//.test(url)
        ? 'La URL debe ser la de la aplicación web de Google Apps Script (https://script.google.com/...).'
        : !/[?&]token=/.test(url)
          ? 'Falta la clave al final de la URL.'
          : !/\/exec(\?|$)/.test(url)
            ? 'Copia la URL de la aplicación web: termina en /exec (no la del editor).'
            : /[?&]token=cambia-esta-clave(&|$)/.test(url) || (url.match(/[?&]token=([^&#]*)/)?.[1].length ?? 0) < 16
              ? 'La clave debe ser tuya y tener al menos 16 caracteres.'
              : null,
    guia: [
      'Pulsa “Copiar código” (arriba). Ya lleva tu clave dentro: no tienes que cambiar nada.',
      'Abre script.google.com con la cuenta de Google donde te llegan los correos de Classroom y pulsa “Nuevo proyecto”.',
      'Borra lo que haya en el editor, pega el código y guarda (Ctrl + S).',
      'Arriba, elige la función “probar” y pulsa Ejecutar. Acepta los permisos (Configuración avanzada → Ir al proyecto → Permitir).',
      'Implementar → Nueva implementación → engranaje → Aplicación web. Ejecutar como: Yo. Quién tiene acceso: Cualquier persona. Implementar.',
      'Copia la URL de la aplicación web (termina en /exec), pégala aquí y pulsa Conectar.',
      'Opcional, para que las tareas entregadas pasen solas a Hecho: en el editor, Servicios → + → Google Classroom API → Añadir, y vuelve a implementar.',
    ],
    aProyecto: (t) => ({
      titulo: t.titulo || 'Tarea de Classroom',
      descripcion: descripcionDe(
        [
          t.curso && `**Curso:** ${t.curso}`,
          t.profesor && `**Profesor:** ${t.profesor}`,
          t.entrega && `**Entrega:** ${fechaLegible(t.entrega)}`,
        ],
        t.texto,
      ),
      fecha: t.entrega || t.recibido.slice(0, 10),
      estado: 'por_hacer',
      prioridad: t.entrega && diasHasta(t.entrega) <= 2 ? 'alta' : 'media',
      asignatura: t.curso || '',
      origen: { tipo: 'classroom', id: t.id, curso: t.curso || '', enlace: t.enlace || '' },
    }),
  },

  moodle: {
    clave: 'moodle',
    nombre: 'Moodle',
    corto: 'Moodle',
    Icono: IconoMoodle,
    color: 'bg-warning/10 text-warning',
    descripcion: 'Cada entrega del calendario de Moodle se convierte en un proyecto en Por hacer.',
    etiquetaUrl: 'Enlace de exportación del calendario',
    placeholder: 'https://.../moodle/calendar/export_execute.php?userid=...&authtoken=...',
    validar: (url) =>
      !/^https:\/\/.+\/calendar\/export_execute\.php\?/.test(url)
        ? 'Pega el enlace de “Exportar calendario” de Moodle (contiene /calendar/export_execute.php).'
        : !/[?&]authtoken=/.test(url)
          ? 'Al enlace le falta el authtoken.'
          : null,
    guia: [
      'Entra en tu Moodle y abre el Calendario.',
      'Pulsa “Importar o exportar calendarios” → “Exportar calendario”.',
      'En “Eventos a exportar” elige Todos (o Eventos de cursos); en “Periodo”, Recientes y próximos.',
      'Pulsa “Obtener URL del calendario” y copia el enlace.',
      'Pégalo aquí y pulsa Conectar.',
    ],
    aProyecto: (t) => ({
      titulo: t.titulo || 'Tarea de Moodle',
      descripcion: descripcionDe(
        [
          t.curso && `**Curso:** ${t.curso}`,
          t.entrega && `**Entrega:** ${fechaLegible(t.entrega)}${t.hora ? `, ${t.hora}` : ''}`,
        ],
        t.texto && t.texto !== t.titulo ? t.texto : '',
      ),
      fecha: t.entrega,
      estado: 'por_hacer',
      prioridad: diasHasta(t.entrega) <= 2 ? 'alta' : 'media',
      asignatura: t.curso || '',
      origen: { tipo: 'moodle', id: t.id, curso: t.curso || '', enlace: t.enlace || '' },
    }),
  },
}

/** Integraciones que no traen tareas, solo sirven de herramienta (GitHub: crear repositorios) */
export const HERRAMIENTAS = {
  github: {
    clave: 'github',
    nombre: 'GitHub',
    corto: 'GitHub',
    Icono: IconoGithub,
    color: 'bg-base-content/10 text-base-content',
    importa: false, // no crea proyectos: solo se usa para crear el repositorio de una entrega
    secreto: true, // el campo es un token: se escribe oculto
    descripcion: 'Crea un repositorio privado en tu GitHub para cada entrega, con un botón en la tarea.',
    etiquetaUrl: 'Token personal de GitHub',
    placeholder: 'ghp_... o github_pat_...',
    validar: (token) =>
      !/^(ghp_|github_pat_)[A-Za-z0-9_]+$/.test(token) ? 'El token de GitHub empieza por ghp_ o github_pat_.' : null,
    guia: [
      'Entra en github.com con tu cuenta → foto de perfil → Settings → Developer settings.',
      'Personal access tokens → Tokens (classic) → Generate new token (classic).',
      'Ponle un nombre (por ejemplo "Gestión de proyectos"), elige la caducidad y marca el permiso "repo".',
      'Pulsa Generate token, copia el token (empieza por ghp_) y pégalo aquí.',
    ],
  },
}
const TODAS = { ...INTEGRACIONES, ...HERRAMIENTAS }

/** El enlace solo si es https (lo que se guarda en la base de datos se pinta como enlace: nada de otros esquemas) */
export const enlaceSeguro = (url) => (typeof url === 'string' && /^https:\/\//i.test(url.trim()) ? url.trim() : undefined)

/** Datos de la integración de la que viene un proyecto (o undefined si se creó a mano) */
export const integracionDe = (proyecto) => INTEGRACIONES[proyecto?.origen?.tipo]

// ---------- Llamadas a la Edge Function de cada integración ----------

async function llamar(clave, cuerpo) {
  const { data, error } = await supabase.functions.invoke(clave, { body: cuerpo })
  if (error) {
    let mensaje = `No se pudo contactar con el servidor de ${TODAS[clave].corto}`
    try {
      mensaje = (await error.context.json()).error ?? mensaje
    } catch {
      /* sin cuerpo */
    }
    throw new Error(mensaje)
  }
  return data
}

export const ultimaSincronizacion = (clave) => Number(localStorage.getItem(`${clave}_ultima`)) || null
export const estadoIntegracion = async (clave) => (await llamar(clave, { accion: 'estado' })).configurado
export const guardarUrl = async (clave, url) => (await llamar(clave, { accion: 'guardar', url })).configurado
export const desconectar = async (clave) => (await llamar(clave, { accion: 'borrar' })).configurado

/**
 * Crea un archivo de Google para una tarea (con el script de Classroom) y devuelve su enlace.
 * tipo: 'documento' (Docs), 'hoja' (Sheets) o 'presentacion' (Slides).
 */
export const crearDocumento = async ({ titulo, asignatura, fecha, tipo = 'documento' }) =>
  (await llamar('classroom', { accion: 'crearDocumento', titulo, asignatura, fecha, tipo })).url

/** Crea un repositorio privado en el GitHub del usuario para una entrega y devuelve su enlace */
export const crearRepositorio = async ({ titulo, asignatura, fecha, descripcion }) =>
  (await llamar('github', { accion: 'crearRepositorio', titulo, asignatura, fecha, descripcion })).url

/** Ramas, últimos commits y pull requests del repositorio de una tarea */
export const leerDesarrollo = (repo) => llamar('github', { accion: 'desarrollo', repo })

/** Crea una rama desde la principal; devuelve { nombre, url } */
export const crearRama = (repo, nombre) => llamar('github', { accion: 'crearRama', repo, nombre })

/** Copia (fork) a tu cuenta de GitHub un repositorio que no es tuyo; devuelve el enlace de la copia */
export const copiarRepositorio = async (repo) => (await llamar('github', { accion: 'fork', repo })).url

const ocupado = {}

/** Pide al servidor las tareas nuevas (el servidor ya las marca como importadas). */
export async function sincronizar(clave) {
  if (ocupado[clave]) return null // evita dos sincronizaciones a la vez (y duplicados)
  ocupado[clave] = true
  try {
    const { total, nuevas, fechas, entregadas } = await llamar(clave, { accion: 'sincronizar' })
    localStorage.setItem(`${clave}_ultima`, String(Date.now()))
    // Las tareas que ya están entregadas entran directamente en Hecho; el resto, en Por hacer
    const entregada = comprobadorEntregadas(entregadas ?? [])
    const proyectos = nuevas.map(INTEGRACIONES[clave].aProyecto).map((p) => (entregada(p) ? { ...p, estado: 'hecho' } : p))
    return { total, nuevas: proyectos, fechas: fechas ?? [], entregadas: entregadas ?? [] }
  } finally {
    ocupado[clave] = false
  }
}
