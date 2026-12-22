import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Avatar from './Avatar'
import { IconoCerrar, IconoComentario, IconoFlecha } from './Iconos'
import { InsigniaPro } from './Pro'
import { useChat } from '../hooks/useChat'

const hora = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
const dia = (t) => {
  const d = new Date(t)
  const hoy = new Date()
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1)
  if (d.toDateString() === hoy.toDateString()) return 'Hoy'
  if (d.toDateString() === ayer.toDateString()) return 'Ayer'
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}
const SEGUIDOS = 5 * 60 * 1000 // mensajes de la misma persona con menos de 5 min se agrupan

/**
 * Botón "Chat" de la cabecera de la tabla. Es del plan Pro: sin suscripción no se carga nada y el botón
 * abre la ventana "Hazte Pro" (quien de verdad lo impide es la base de datos: supabase/chat-pro.sql).
 */
export default function ChatDeTabla({ plan, onPro, ...props }) {
  if (plan.esPro) return <ChatPro {...props} />
  return (
    <button
      className="btn btn-sm bg-base-100 border-base-300 font-normal"
      disabled={plan.cargando}
      onClick={() => onPro('El chat de las tablas compartidas es del plan Pro. Hazte Pro para leer y escribir mensajes.')}
    >
      <IconoComentario className="size-4" />
      Chat
      {!plan.cargando && <InsigniaPro />}
    </button>
  )
}

/** El botón con los mensajes sin leer y su panel. Quién está abierto lo decide App. */
function ChatPro({ tablero, usuarioId, abierto, onAbrir, onCerrar }) {
  const chat = useChat(tablero.id, usuarioId, abierto)
  return (
    <>
      <button className="btn btn-sm bg-base-100 border-base-300 font-normal" onClick={onAbrir}>
        <IconoComentario className="size-4" />
        Chat
        {chat.noLeidos > 0 && <span className="badge badge-primary badge-xs">{chat.noLeidos > 99 ? '99+' : chat.noLeidos}</span>}
      </button>
      {abierto && <PanelChat chat={chat} tablero={tablero} usuarioId={usuarioId} onCerrar={onCerrar} />}
    </>
  )
}

const DURACION_AVISO = 7000

/** Avisos flotantes de mensajes nuevos (arriba a la derecha; en el móvil, arriba del todo) */
export function AvisosChat({ avisos, onAbrir, onQuitar }) {
  return (
    <div className="fixed z-[70] top-3 inset-x-3 md:inset-x-auto md:top-20 md:right-6 md:w-80 flex flex-col gap-2 pointer-events-none" aria-live="polite">
      {avisos.map((a) => (
        <Aviso key={a.id} aviso={a} onAbrir={() => onAbrir(a)} onQuitar={() => onQuitar(a.id)} />
      ))}
    </div>
  )
}

function Aviso({ aviso, onAbrir, onQuitar }) {
  const [pausa, setPausa] = useState(false)
  // Se va solo a los pocos segundos (salvo con el ratón encima)
  useEffect(() => {
    if (pausa) return
    const t = setTimeout(onQuitar, DURACION_AVISO)
    return () => clearTimeout(t)
  }, [pausa, onQuitar])

  return (
    <div
      role="status"
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      className="aviso-chat pointer-events-auto flex items-start gap-3 rounded-xl border border-base-300 bg-base-100 p-3 shadow-xl"
    >
      <button className="flex items-start gap-3 flex-1 min-w-0 text-left" onClick={onAbrir}>
        <Avatar nombre={aviso.autor.nombre} foto={aviso.autor.foto} className="size-9 text-xs" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold truncate">{aviso.autor.nombre}</span>
          <span className="block text-xs text-base-content/60 truncate">en {aviso.tablero.nombre}</span>
          <span className="block text-sm mt-1 line-clamp-2 break-words">{aviso.texto}</span>
        </span>
      </button>
      <button className="btn btn-ghost btn-xs btn-square -mr-1 -mt-1" onClick={onQuitar} aria-label="Cerrar aviso">
        <IconoCerrar className="size-3.5" />
      </button>
    </div>
  )
}

/** Panel lateral con el chat de una tabla compartida */
function PanelChat({ chat, tablero, usuarioId, onCerrar }) {
  const { mensajes, cargando, disponible, enviar, borrar } = chat
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const lista = useRef(null)
  const caja = useRef(null)
  const abajo = useRef(true) // si el usuario está al final, los mensajes nuevos le bajan la vista
  const personas = new Map(tablero.personas.map((p) => [p.id, p]))

  useEffect(() => caja.current?.focus(), [])

  // Escape cierra el chat
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && !document.querySelector('.modal-open') && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  useLayoutEffect(() => {
    const el = lista.current
    if (el && abajo.current) el.scrollTop = el.scrollHeight
  }, [mensajes, cargando])

  const mandar = async (e) => {
    e?.preventDefault()
    if (!texto.trim() || enviando) return
    setEnviando(true)
    setError('')
    try {
      abajo.current = true
      await enviar(texto)
      setTexto('')
      if (caja.current) caja.current.style.height = 'auto'
    } catch (err) {
      setError(err.message)
    }
    setEnviando(false)
    caja.current?.focus()
  }

  const quitar = async (id) => {
    setError('')
    try {
      await borrar(id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <aside className="fixed inset-0 z-[60] md:inset-auto md:bottom-6 md:right-6 md:w-96 md:h-[min(34rem,calc(100vh-7rem))] flex flex-col bg-base-100 md:rounded-2xl md:border border-base-300 md:shadow-2xl overflow-hidden">
      <header className="flex items-center gap-3 h-14 px-4 border-b border-base-300 shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold truncate">Chat · {tablero.nombre}</h2>
          <div className="flex -space-x-1.5 mt-1">
            {tablero.personas.slice(0, 8).map((p) => (
              <Avatar key={p.id} nombre={p.nombre} foto={p.foto} className="size-5 text-[9px] ring-2 ring-base-100" />
            ))}
          </div>
        </div>
        <button className="btn btn-sm btn-ghost btn-square" onClick={onCerrar} aria-label="Cerrar chat">
          <IconoCerrar className="size-4" />
        </button>
      </header>

      <div
        ref={lista}
        onScroll={(e) => {
          const el = e.currentTarget
          abajo.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
        className="flex-1 overflow-y-auto px-4 py-3"
      >
        {cargando ? (
          <div className="grid place-items-center h-full">
            <span className="loading loading-spinner loading-sm text-base-content/50" />
          </div>
        ) : !disponible ? (
          <p className="text-sm text-base-content/60 text-center mt-10">
            El chat aún no está activado: ejecuta <code>supabase/chat.sql</code> en Supabase → SQL Editor.
          </p>
        ) : !mensajes.length ? (
          <div className="text-center mt-16 text-sm text-base-content/60">
            <p className="font-medium text-base-content">Aún no hay mensajes</p>
            <p className="mt-1">Escribe el primero: lo verán todos los miembros de la tabla.</p>
          </div>
        ) : (
          mensajes.map((m, i) => {
            const antes = mensajes[i - 1]
            const nuevoDia = !antes || dia(antes.fecha) !== dia(m.fecha)
            const seguido = !nuevoDia && antes.autorId === m.autorId && m.fecha - antes.fecha < SEGUIDOS
            const mio = m.autorId === usuarioId
            const autor = personas.get(m.autorId)
            const puedeBorrar = mio || tablero.soyPropietario
            return (
              <Fragment key={m.id}>
                {nuevoDia && (
                  <div className="divider text-xs text-base-content/50 my-3 first-letter:uppercase">{dia(m.fecha)}</div>
                )}
                <div className={`group/msg flex gap-2 ${mio ? 'flex-row-reverse' : ''} ${seguido ? 'mt-0.5' : 'mt-3'}`}>
                  {mio ? null : seguido ? (
                    <span className="size-7 shrink-0" />
                  ) : (
                    <Avatar nombre={autor?.nombre ?? 'Usuario'} foto={autor?.foto} className="size-7 text-[10px]" />
                  )}
                  <div className={`flex flex-col min-w-0 max-w-[80%] ${mio ? 'items-end' : 'items-start'}`}>
                    {!seguido && !mio && (
                      <span className="text-xs text-base-content/60 mb-0.5 px-1">{autor?.nombre ?? 'Antiguo miembro'}</span>
                    )}
                    <div className={`flex items-center gap-1 ${mio ? 'flex-row-reverse' : ''}`}>
                      <p
                        title={hora(m.fecha)}
                        className={`rounded-2xl px-3 py-1.5 text-sm whitespace-pre-wrap break-words ${
                          mio ? 'bg-primary text-primary-content' : 'bg-base-200'
                        }`}
                      >
                        {m.texto}
                      </p>
                      {puedeBorrar && (
                        <button
                          className="btn btn-ghost btn-xs btn-square opacity-0 group-hover/msg:opacity-60 hover:!opacity-100 focus:opacity-100"
                          onClick={() => quitar(m.id)}
                          aria-label="Borrar mensaje"
                          title="Borrar mensaje"
                        >
                          <IconoCerrar className="size-3" />
                        </button>
                      )}
                    </div>
                    {!mensajes[i + 1] || mensajes[i + 1].autorId !== m.autorId || mensajes[i + 1].fecha - m.fecha >= SEGUIDOS ? (
                      <span className="text-[10px] text-base-content/40 mt-0.5 px-1">{hora(m.fecha)}</span>
                    ) : null}
                  </div>
                </div>
              </Fragment>
            )
          })
        )}
      </div>

      {error && <p className="px-4 pb-1 text-xs text-error">{error}</p>}
      <form onSubmit={mandar} className="flex items-end gap-2 p-3 border-t border-base-300 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <textarea
          ref={caja}
          rows={1}
          value={texto}
          maxLength={2000}
          disabled={!disponible}
          placeholder="Escribe un mensaje..."
          onChange={(e) => {
            setTexto(e.target.value)
            e.target.style.height = 'auto'
            e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`
          }}
          onKeyDown={(e) => {
            // Intro envía; Mayús + Intro hace un salto de línea
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              mandar()
            }
          }}
          className="textarea flex-1 min-h-10 resize-none text-sm leading-snug py-2"
        />
        <button className="btn btn-primary btn-square" disabled={!texto.trim() || enviando || !disponible} aria-label="Enviar">
          {enviando ? <span className="loading loading-spinner loading-xs" /> : <IconoFlecha className="size-4" />}
        </button>
      </form>
    </aside>
  )
}
