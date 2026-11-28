// ¿Está entregada esta tarea en Classroom?
// Se reconoce por el enlace de la tarea (…/a/<id>/…) o, si no, por título y curso.

const idTarea = (enlace) => enlace?.match(/\/a\/([^/?#]+)/)?.[1]
const normal = (s) => (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
const claveDe = (titulo, curso) => `${normal(titulo)}|${normal(curso)}`

/** entregadas: [{ titulo, curso, enlace }] → función (proyecto) => true si está entregada */
export function comprobadorEntregadas(entregadas = []) {
  const porEnlace = new Set(entregadas.map((e) => idTarea(e.enlace)).filter(Boolean))
  const porTitulo = new Set(entregadas.map((e) => claveDe(e.titulo, e.curso)))
  return (p) => {
    const id = idTarea(p.origen?.enlace)
    return Boolean((id && porEnlace.has(id)) || porTitulo.has(claveDe(p.titulo, p.origen?.curso || p.asignatura)))
  }
}
