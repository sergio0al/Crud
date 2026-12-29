import { useEffect } from 'react'
import Posit from './Posit'

/** Celebración breve al terminar la última tarea pendiente de un tablero. Se va sola. */
export default function TodoHecho({ tablero, onFin }) {
  useEffect(() => {
    const t = setTimeout(onFin, 5000)
    return () => clearTimeout(t)
  }, [onFin])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-[1000] flex justify-center md:bottom-8">
      <div className="posit-entra flex items-end gap-4 rounded-xl border border-base-300 bg-base-100 pl-5 pr-7 pt-2 text-base-content shadow-xl">
        <Posit gesto="celebra" suelo={false} className="-mt-12 -mb-px w-28 shrink-0" />
        <div className="self-center py-4">
          <p className="font-semibold">¡Todo hecho!</p>
          <p className="text-sm text-base-content/60">{tablero ? `No queda nada pendiente en ${tablero}.` : 'No te queda nada pendiente.'}</p>
        </div>
      </div>
    </div>
  )
}
