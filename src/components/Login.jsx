import { useState } from 'react'
import { LONGITUD_MINIMA, cambiarMiPassword, iniciarSesion, recuperarPassword, registrarse } from '../auth'
import Modal from './Modal'
import Posit from './Posit'
import { IconoLogo, NombreMarca } from './Iconos'

/** Al volver del enlace "recuperar contraseña" del correo: elegir la nueva */
export function ModalNuevaPassword({ onCerrar }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)
  const [guardando, setGuardando] = useState(false)

  const guardar = async (e) => {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      await cambiarMiPassword(password)
      setListo(true)
    } catch (err) {
      setError(err.message)
    }
    setGuardando(false)
  }

  return (
    <Modal ancho="max-w-sm" onCerrar={onCerrar}>
      <form onSubmit={guardar} className="p-6 space-y-4">
        <h3 className="text-base font-semibold">Nueva contraseña</h3>
        {listo ? (
          <>
            <div role="status" className="alert alert-success alert-soft py-2 text-sm">Contraseña cambiada. Ya puedes usarla para entrar.</div>
            <button type="button" className="btn btn-primary w-full" onClick={onCerrar}>Continuar</button>
          </>
        ) : (
          <>
            {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
            <input type="password" className="input w-full" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={`Al menos ${LONGITUD_MINIMA} caracteres`} minLength={LONGITUD_MINIMA} autoComplete="new-password" autoFocus required />
            <button className="btn btn-primary w-full" disabled={guardando}>
              {guardando && <span className="loading loading-spinner loading-xs" />}
              Guardar contraseña
            </button>
          </>
        )}
      </form>
    </Modal>
  )
}

// Entrar, crear una cuenta o pedir un enlace para cambiar la contraseña
export default function Login({ onEntrar }) {
  const [modo, setModo] = useState('entrar') // 'entrar' | 'registro' | 'recuperar'
  const [form, setForm] = useState({ nombre: '', email: '', password: '', acepto: false })
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('') // mensaje de éxito (revisa tu correo…)
  const [enviando, setEnviando] = useState(false)
  const [escribiendoClave, setEscribiendoClave] = useState(false) // Pósit cierra los ojos

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const irA = (m) => {
    setModo(m)
    setError('')
    setAviso('')
  }

  const enviar = async (e) => {
    e.preventDefault()
    setEnviando(true)
    setError('')
    setAviso('')
    try {
      if (modo === 'entrar') return onEntrar(await iniciarSesion(form.email, form.password))
      if (modo === 'registro') {
        if (!form.acepto) throw new Error('Tienes que aceptar los términos y la política de privacidad')
        const usuario = await registrarse(form)
        if (usuario) return onEntrar(usuario)
        setAviso(`Te hemos enviado un correo a ${form.email.trim()}. Abre el enlace para activar tu cuenta y luego inicia sesión.`)
        setModo('entrar')
      }
      if (modo === 'recuperar') {
        await recuperarPassword(form.email)
        setAviso('Si ese correo tiene cuenta, te llegará un enlace para poner una contraseña nueva. Mira también en spam.')
        setModo('entrar')
      }
    } catch (err) {
      setError(err.message)
    }
    setEnviando(false)
  }

  const titulo = { entrar: 'Inicia sesión para continuar', registro: 'Crea tu cuenta gratis', recuperar: 'Recuperar contraseña' }[modo]
  const boton = { entrar: 'Iniciar sesión', registro: 'Crear cuenta', recuperar: 'Enviarme el enlace' }[modo]

  return (
    <div className="min-h-screen bg-base-200 grid place-items-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-2 mb-4">
          <h1 className="flex items-center gap-3">
            <IconoLogo className="size-10" />
            <NombreMarca className="h-6" />
          </h1>
          <p className="mt-1 text-sm text-base-content/60">Tus tareas, en orden · by Sergio Alonso Rojals</p>
        </div>

        {/* De pie sobre el borde del formulario */}
        <Posit gesto={escribiendoClave && modo !== 'recuperar' ? 'nomira' : 'saluda'} suelo={false} className="mx-auto -mb-1 w-28" />
        <form onSubmit={enviar} className="card bg-base-100 border border-base-300">
          <div className="card-body gap-3">
            <h2 className="text-lg font-semibold text-center">{titulo}</h2>

            {aviso && <div role="status" className="alert alert-success alert-soft py-2 text-sm">{aviso}</div>}
            {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}

            {modo === 'registro' && (
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Nombre</legend>
                <input name="nombre" value={form.nombre} onChange={cambiar} className="input w-full" placeholder="Cómo te verán los demás"
                  maxLength={60} autoComplete="name" required />
              </fieldset>
            )}

            <fieldset className="fieldset">
              <legend className="fieldset-legend">Correo electrónico</legend>
              <input name="email" type="email" value={form.email} onChange={cambiar} className="input w-full" placeholder="tu@correo.com"
                autoComplete="email" autoFocus required />
            </fieldset>

            {modo !== 'recuperar' && (
              <fieldset className="fieldset">
                <legend className="fieldset-legend flex w-full justify-between">
                  Contraseña
                  {modo === 'entrar' && (
                    <button type="button" className="link link-hover font-normal text-base-content/60" onClick={() => irA('recuperar')}>
                      ¿La has olvidado?
                    </button>
                  )}
                </legend>
                <input name="password" type="password" value={form.password} onChange={cambiar} className="input w-full"
                  onFocus={() => setEscribiendoClave(true)} onBlur={() => setEscribiendoClave(false)}
                  placeholder={modo === 'registro' ? `Al menos ${LONGITUD_MINIMA} caracteres` : '••••'}
                  minLength={modo === 'registro' ? LONGITUD_MINIMA : undefined}
                  autoComplete={modo === 'registro' ? 'new-password' : 'current-password'} required />
              </fieldset>
            )}

            {modo === 'registro' && (
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <input type="checkbox" name="acepto" checked={form.acepto} onChange={cambiar} className="checkbox checkbox-sm mt-0.5" />
                <span className="text-base-content/70">
                  Acepto los <a className="link" href="/terminos" target="_blank" rel="noreferrer">términos de uso</a> y la{' '}
                  <a className="link" href="/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>.
                </span>
              </label>
            )}

            <button type="submit" className="btn btn-primary w-full mt-2" disabled={enviando}>
              {enviando && <span className="loading loading-spinner loading-xs" />}
              {boton}
            </button>

            <p className="text-sm text-center text-base-content/60">
              {modo === 'entrar' ? (
                <>¿No tienes cuenta? <button type="button" className="link link-primary" onClick={() => irA('registro')}>Créala gratis</button></>
              ) : (
                <button type="button" className="link link-primary" onClick={() => irA('entrar')}>Volver a iniciar sesión</button>
              )}
            </p>
          </div>
        </form>

        <nav className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-base-content/50">
          <a className="link link-hover" href="/aviso-legal">Aviso legal</a>
          <a className="link link-hover" href="/privacidad">Privacidad</a>
          <a className="link link-hover" href="/terminos">Términos</a>
          <a className="link link-hover" href="/cookies">Cookies</a>
        </nav>
      </div>
    </div>
  )
}
