import { useState } from 'react'
import { iniciales } from '../auth'

/** Foto de la persona o, si no tiene (o no carga), sus iniciales. El tamaño y el texto van en className. */
export default function Avatar({ nombre = '', foto, className = 'size-8 text-xs' }) {
  const [fallida, setFallida] = useState(null) // la foto que no cargó (si cambia, se vuelve a intentar)
  if (foto && fallida !== foto)
    return (
      <img src={foto} alt={nombre} title={nombre || undefined} onError={() => setFallida(foto)}
        className={`shrink-0 rounded-full object-cover bg-base-200 ${className}`} />
    )
  return (
    <span title={nombre || undefined}
      className={`grid place-items-center shrink-0 rounded-full bg-primary text-primary-content font-medium ${className}`}>
      {iniciales(nombre) || '?'}
    </span>
  )
}

/** Botón para elegir una imagen del dispositivo */
export function ElegirFoto({ onElegir, children, className = 'btn btn-sm', disabled }) {
  return (
    <label className={`${className} ${disabled ? 'btn-disabled' : ''}`}>
      {children}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={disabled}
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = '' // para poder volver a elegir la misma
          if (archivo) onElegir(archivo)
        }} />
    </label>
  )
}
