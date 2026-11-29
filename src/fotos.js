// Fotos de perfil y de tablas compartidas (Supabase Storage, bucket público "fotos")
import { supabase } from './supabase'

const LADO = 256 // píxeles: las fotos se guardan cuadradas y pequeñas

/** Recorta la imagen al cuadrado central y la reduce a 256×256 en JPEG (también quita los datos EXIF) */
async function cuadrada(archivo) {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige una imagen (JPG, PNG o WebP)')
  if (archivo.size > 15 * 1024 * 1024) throw new Error('La imagen es demasiado grande (máximo 15 MB)')
  const imagen = await createImageBitmap(archivo)
  const lado = Math.min(imagen.width, imagen.height)
  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = LADO
  lienzo
    .getContext('2d')
    .drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO, LADO)
  imagen.close()
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar la imagen'))), 'image/jpeg', 0.85))
}

/** Sube la foto a "carpeta/foto.jpg" (sustituye la anterior) y devuelve su enlace público */
async function subir(carpeta, archivo) {
  const ruta = `${carpeta}/foto.jpg`
  const { error } = await supabase.storage
    .from('fotos')
    .upload(ruta, await cuadrada(archivo), { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' })
  if (error) throw new Error(error.message)
  // ?v= para que el navegador no siga enseñando la foto anterior
  return `${supabase.storage.from('fotos').getPublicUrl(ruta).data.publicUrl}?v=${Date.now()}`
}

export const subirFotoPerfil = (usuarioId, archivo) => subir(`perfiles/${usuarioId}`, archivo)
export const subirFotoTabla = (tableroId, archivo) => subir(`tablas/${tableroId}`, archivo)

export async function guardarFotoTabla(tableroId, foto) {
  const { error } = await supabase.from('tableros').update({ foto }).eq('id', tableroId)
  if (error) throw new Error(error.message)
}
