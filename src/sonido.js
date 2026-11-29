// Sonidito de aviso generado con Web Audio (sin archivos de audio).
// Los navegadores no dejan sonar nada hasta que el usuario ha tocado la página,
// así que el contexto se crea (o se reanuda) con la primera pulsación.

let contexto = null

const preparar = () => {
  try {
    contexto ??= new (window.AudioContext || window.webkitAudioContext)()
    if (contexto.state === 'suspended') contexto.resume()
  } catch {
    contexto = null
  }
}

if (typeof window !== 'undefined') {
  for (const evento of ['pointerdown', 'keydown']) window.addEventListener(evento, preparar, { once: true, capture: true })
}

/** Dos notas cortas y suaves, tipo "din-don" */
export function sonarAviso() {
  preparar()
  if (!contexto || contexto.state !== 'running') return
  const ahora = contexto.currentTime
  for (const [frecuencia, inicio] of [[880, 0], [1318.5, 0.12]]) {
    const osc = contexto.createOscillator()
    const volumen = contexto.createGain()
    osc.type = 'sine'
    osc.frequency.value = frecuencia
    volumen.gain.setValueAtTime(0, ahora + inicio)
    volumen.gain.linearRampToValueAtTime(0.18, ahora + inicio + 0.015)
    volumen.gain.exponentialRampToValueAtTime(0.001, ahora + inicio + 0.35)
    osc.connect(volumen).connect(contexto.destination)
    osc.start(ahora + inicio)
    osc.stop(ahora + inicio + 0.4)
  }
}
