import { useEffect, useRef } from 'react'
import { supabase } from '../supabase'
import { sonarAviso } from '../sonido'

/**
 * Avisa de los mensajes nuevos de cualquier tabla compartida, estés en el apartado que estés.
 * RLS hace que solo lleguen los de las tablas de las que eres miembro.
 * No avisa de tus propios mensajes ni de los del chat que tienes abierto delante.
 *
 * onAviso({ id, tablero, autor, texto }) se llama con cada mensaje que merece aviso;
 * onAbrir(tableroId) al pulsar el aviso del sistema.
 */
export function useAvisosChat({ usuarioId, tableros, chatVisible, preferencias, onAviso, onAbrir }) {
  // Refs para no volver a suscribirse cada vez que cambia algo
  const datos = useRef({})
  useEffect(() => {
    datos.current = { tableros, chatVisible, preferencias, onAviso, onAbrir }
  })

  useEffect(() => {
    const canal = supabase
      .channel(`avisos-chat-${usuarioId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes' }, ({ new: m }) => {
        const { tableros, chatVisible, preferencias, onAviso } = datos.current
        if (!m || m.user_id === usuarioId || preferencias.chatAviso === false) return
        const delante = chatVisible === m.tablero_id && document.visibilityState === 'visible'
        if (delante) return
        const tablero = tableros.find((t) => t.id === m.tablero_id)
        if (!tablero) return
        const autor = tablero.personas.find((p) => p.id === m.user_id) ?? { nombre: 'Alguien', foto: null }

        if (preferencias.chatSonido !== false) sonarAviso()
        onAviso({ id: m.id, tablero, autor, texto: m.texto })

        // Si la pestaña está en segundo plano, también aviso del sistema (si se dio permiso)
        if (document.visibilityState === 'hidden' && preferencias.chatSistema && 'Notification' in window && Notification.permission === 'granted') {
          try {
            const n = new Notification(`${autor.nombre} · ${tablero.nombre}`, { body: m.texto.slice(0, 140), tag: `chat-${m.tablero_id}`, icon: '/favicon.svg' })
            n.onclick = () => {
              window.focus()
              datos.current.onAbrir?.(tablero.id)
              n.close()
            }
          } catch {
            // Algunos navegadores (Android) no permiten crear notificaciones así: se ignora
          }
        }
      })
      .subscribe()
    return () => supabase.removeChannel(canal)
  }, [usuarioId])
}
