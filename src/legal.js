// Datos de las páginas legales (/aviso-legal, /privacidad, /terminos, /cookies).
// PLANTILLA: completa DATOS con los tuyos y haz que lo revise alguien que sepa de derecho antes de cobrar.

export const DATOS = {
  titular: 'Sergio Alonso Rojals',
  nif: '[TU NIF]',
  domicilio: '[TU DIRECCIÓN POSTAL]',
  correo: '[CORREO DE CONTACTO]',
  web: typeof window !== 'undefined' ? window.location.host : 'sarflow',
  actualizado: '30 de noviembre de 2026',
}

export const DATOS_PENDIENTES = Object.values(DATOS).some((v) => String(v).startsWith('['))

export const RUTAS_LEGALES = {
  '/aviso-legal': { titulo: 'Aviso legal', corto: 'Aviso legal' },
  '/privacidad': { titulo: 'Política de privacidad', corto: 'Privacidad' },
  '/terminos': { titulo: 'Términos de uso y contratación', corto: 'Términos' },
  '/cookies': { titulo: 'Política de cookies', corto: 'Cookies' },
}
