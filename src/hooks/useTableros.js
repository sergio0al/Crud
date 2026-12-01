import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'

const mensaje = (error) => error.message?.replace(/^.*?exception:\s*/i, '') ?? String(error)
const comprobar = ({ error }) => {
  if (error) throw new Error(mensaje(error))
}

/**
 * Tablas compartidas de las que el usuario es miembro.
 * Se actualizan solas si alguien te añade, te quita o renombra una tabla.
 */
export function useTableros(usuarioId) {
  const [tableros, setTableros] = useState([])
  const [disponible, setDisponible] = useState(true) // false si aún no se ejecutó compartidos.sql
  const [invitaciones, setInvitaciones] = useState([]) // invitaciones que me han hecho y aún no he respondido

  // Si aún no existe la función (invitaciones.sql sin ejecutar), no hay invitaciones que enseñar
  const cargarInvitaciones = useCallback(async () => {
    const { data, error } = await supabase.rpc('mis_invitaciones')
    setInvitaciones(error ? [] : (data ?? []))
  }, [])

  const cargar = useCallback(async () => {
    cargarInvitaciones()
    const leer = (columnas) => supabase.from('tableros').select(`${columnas}, tablero_miembros(user_id, rol)`).order('creado')
    let [{ data, error }, { data: gente }] = await Promise.all([
      leer('id, nombre, creador, creado, foto, columnas'),
      supabase.rpc('companeros'), // nombres (y fotos) de las personas de mis tablas
    ])
    // Si aún no existe la columna "columnas" (columnas.sql sin ejecutar), se lee sin ella
    if (error && /columnas/.test(error.message)) ({ data, error } = await leer('id, nombre, creador, creado, foto'))
    // Si aún no existe la columna "foto" (fotos.sql sin ejecutar), se lee sin ella
    if (error && /foto/.test(error.message)) ({ data, error } = await leer('id, nombre, creador, creado'))
    const personas = new Map((gente ?? []).map((g) => [g.id, g]))
    if (error) {
      setDisponible(false)
      setTableros([])
      return
    }
    setDisponible(true)
    setTableros(
      data.map((t) => ({
        id: t.id,
        nombre: t.nombre,
        foto: t.foto ?? null,
        columnas: t.columnas ?? {},
        miembros: t.tablero_miembros.length,
        // Personas de la tabla (para asignarles tareas)
        personas: t.tablero_miembros
          .map((m) => ({ id: m.user_id, nombre: personas.get(m.user_id)?.nombre ?? 'Usuario', foto: personas.get(m.user_id)?.foto ?? null }))
          .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
        soyPropietario: t.tablero_miembros.some((m) => m.user_id === usuarioId && m.rol === 'propietario'),
      })),
    )
  }, [usuarioId, cargarInvitaciones])

  useEffect(() => {
    cargar()
    let espera
    const recargar = () => {
      clearTimeout(espera)
      espera = setTimeout(cargar, 400)
    }
    const canal = supabase
      .channel(`tableros-${usuarioId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tableros' }, recargar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tablero_miembros' }, recargar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invitaciones' }, recargar)
      .subscribe()
    return () => {
      clearTimeout(espera)
      supabase.removeChannel(canal)
    }
  }, [cargar, usuarioId])

  const crear = async (nombre) => {
    const { data, error } = await supabase.rpc('crear_tablero', { nombre })
    if (error) throw new Error(mensaje(error))
    await cargar()
    return data
  }

  const renombrar = async (id, nombre) => {
    comprobar(await supabase.from('tableros').update({ nombre: nombre.trim() }).eq('id', id))
    await cargar()
  }

  // Nombre y color de las columnas (solo el propietario)
  const cambiarColumnas = async (id, columnas) => {
    const { error } = await supabase.from('tableros').update({ columnas }).eq('id', id)
    if (error && /columnas/.test(error.message)) throw new Error('Falta ejecutar supabase/columnas.sql en Supabase')
    if (error) throw new Error(mensaje(error))
    await cargar()
  }

  const eliminar = async (id) => {
    comprobar(await supabase.from('tableros').delete().eq('id', id))
    await cargar()
  }

  const salir = async (id) => {
    comprobar(await supabase.from('tablero_miembros').delete().eq('tablero_id', id).eq('user_id', usuarioId))
    await cargar()
  }

  const miembros = async (id) => {
    const { data, error } = await supabase.rpc('miembros_tablero', { t: id })
    if (error) throw new Error(mensaje(error))
    return data
  }

  // La persona no entra en la tabla hasta que acepta la invitación
  const invitar = async (id, correo) => {
    comprobar(await supabase.rpc('invitar_a_tablero', { t: id, correo }))
    await cargar()
  }

  /** Invitaciones sin responder de una tabla (solo las ve su propietario); null si falta invitaciones.sql */
  const pendientes = async (id) => {
    const { data, error } = await supabase
      .from('invitaciones')
      .select('id, email, creado')
      .eq('tablero_id', id)
      .gt('creado', new Date(Date.now() - 14 * 86400000).toISOString())
      .order('creado')
    return error ? null : data
  }

  // Cancelar (propietario) o rechazar (persona invitada): las dos borran la invitación
  const borrarInvitacion = async (invitacionId) => {
    comprobar(await supabase.from('invitaciones').delete().eq('id', invitacionId))
    await cargar()
  }

  /** Acepta una invitación y devuelve el id de la tabla */
  const aceptar = async (invitacionId) => {
    const { data, error } = await supabase.rpc('aceptar_invitacion', { invitacion: invitacionId })
    if (error) throw new Error(mensaje(error))
    await cargar()
    return data
  }

  const quitar = async (id, userId) => {
    comprobar(await supabase.from('tablero_miembros').delete().eq('tablero_id', id).eq('user_id', userId))
    await cargar()
  }

  return {
    tableros, disponible, crear, renombrar, cambiarColumnas, eliminar, salir, miembros, invitar, quitar,
    invitaciones, pendientes, aceptar, rechazar: borrarInvitacion, cancelarInvitacion: borrarInvitacion,
  }
}
