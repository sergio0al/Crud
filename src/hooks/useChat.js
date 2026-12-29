import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'

const LIMITE = 100 // mensajes que se cargan al abrir la tabla
const mensaje = (error) => error.message?.replace(/^.*?exception:\s*/i, '') ?? String(error)
const claveVisto = (usuarioId, tableroId) => `chat_visto_${usuarioId}_${tableroId}`
const desdeFila = (f) => ({ id: f.id, autorId: f.user_id, texto: f.texto, fecha: Date.parse(f.creado) })

/**
 * Chat de una tabla compartida: los últimos mensajes y los nuevos al momento.
 * "noLeidos" cuenta los mensajes de los demás desde la última vez que se abrió el chat (en este dispositivo).
 */
export function useChat(tableroId, usuarioId, abierto) {
  const [mensajes, setMensajes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [disponible, setDisponible] = useState(true) // false si aún no se ejecutó chat.sql
  const [visto, setVisto] = useState(() => Number(localStorage.getItem(claveVisto(usuarioId, tableroId))) || 0)

  const cargar = useCallback(async () => {
    const { data, error } = await supabase
      .from('mensajes')
      .select('id, user_id, texto, creado')
      .eq('tablero_id', tableroId)
      .order('creado', { ascending: false })
      .limit(LIMITE)
    setCargando(false)
    if (error) return setDisponible(false)
    setDisponible(true)
    setMensajes(data.reverse().map(desdeFila))
  }, [tableroId])

  useEffect(() => {
    cargar()
    const canal = supabase
      .channel(`chat-${tableroId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `tablero_id=eq.${tableroId}` }, ({ new: f }) =>
        setMensajes((ms) => (ms.some((m) => m.id === f.id) ? ms : [...ms, desdeFila(f)])),
      )
      // Con RLS, al borrar solo llega el id: se quita si es de esta tabla
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'mensajes' }, ({ old }) =>
        setMensajes((ms) => ms.filter((m) => m.id !== old.id)),
      )
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') cargar() // por si llegó algo mientras se conectaba (o tras reconectar)
      })
    return () => supabase.removeChannel(canal)
  }, [cargar, tableroId])

  // Con el chat abierto, todo lo que hay se da por leído
  const ultimo = mensajes.at(-1)?.fecha ?? 0
  useEffect(() => {
    if (!abierto || ultimo <= visto) return
    localStorage.setItem(claveVisto(usuarioId, tableroId), String(ultimo))
    setVisto(ultimo)
  }, [abierto, ultimo, visto, usuarioId, tableroId])

  const noLeidos = abierto ? 0 : mensajes.filter((m) => m.autorId !== usuarioId && m.fecha > visto).length

  const enviar = async (texto) => {
    const limpio = texto.trim()
    if (!limpio) return
    const { data, error } = await supabase
      .from('mensajes')
      .insert({ tablero_id: tableroId, texto: limpio })
      .select('id, user_id, texto, creado')
      .single()
    // 42501: lo rechaza la base de datos (ya no es miembro o se le ha acabado Pro)
    if (error?.code === '42501') throw new Error('No puedes escribir aquí: necesitas Trazenda Pro y ser miembro de la tabla.')
    if (error) throw new Error(mensaje(error))
    setMensajes((ms) => (ms.some((m) => m.id === data.id) ? ms : [...ms, desdeFila(data)]))
  }

  const borrar = async (id) => {
    const { error } = await supabase.from('mensajes').delete().eq('id', id)
    if (error) throw new Error(mensaje(error))
    setMensajes((ms) => ms.filter((m) => m.id !== id))
  }

  return { mensajes, cargando, disponible, noLeidos, enviar, borrar }
}
