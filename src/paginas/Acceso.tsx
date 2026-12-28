import { useState, type FormEvent } from 'react'
import type { AuthError, SupabaseClient } from '@supabase/supabase-js'

function explicar(e: AuthError) {
  if (e.code === 'invalid_credentials') return 'Email o contraseña incorrectos.'
  if (e.code === 'email_not_confirmed') return 'Falta confirmar el email. Busca el mensaje en tu correo.'
  if (e.code === 'weak_password') return 'La contraseña es demasiado débil. Usa una más larga.'
  if (e.code === 'same_password') return 'La contraseña nueva tiene que ser distinta de la anterior.'
  if (e.status === 429) return 'Demasiados intentos. Espera unos minutos.'
  if (e.name === 'AuthRetryableFetchError') return 'No hay conexión con el servidor. Inténtalo de nuevo.'
  return 'No se pudo completar. Inténtalo de nuevo.'
}

export function Entrar({ db }: { db: SupabaseClient }) {
  const [olvido, setOlvido] = useState(false)
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true); setError(''); setAviso('')
    const { error } = olvido
      ? await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin })
      : await db.auth.signInWithPassword({ email: email.trim(), password: clave })
    setOcupado(false)
    if (error) setError(explicar(error))
    else if (olvido) setAviso('Si ese email tiene cuenta, te llegará un enlace para cambiar la contraseña.')
  }
  return (
    <main className="acceso">
      <form className="panel" onSubmit={enviar}>
        <h1>Seguimiento financiero</h1>
        <p className="suave">{olvido ? 'Te enviamos un enlace para poner otra contraseña.' : 'Entra con tu cuenta.'}</p>
        <label>Email<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
        {!olvido && <label>Contraseña<input type="password" required autoComplete="current-password" value={clave} onChange={e => setClave(e.target.value)} /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        {aviso && <p role="status">{aviso}</p>}
        <button className="primario" disabled={ocupado}>{olvido ? 'Enviar enlace' : ocupado ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" onClick={() => { setOlvido(!olvido); setError(''); setAviso('') }}>{olvido ? 'Volver' : 'He olvidado mi contraseña'}</button>
      </form>
    </main>
  )
}

export function NuevaClave({ db, onLista }: { db: SupabaseClient; onLista: () => void }) {
  const [clave, setClave] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (clave !== repetida) return setError('Las dos contraseñas no coinciden.')
    setOcupado(true); setError('')
    const { error } = await db.auth.updateUser({ password: clave })
    setOcupado(false)
    if (error) setError(explicar(error)); else onLista()
  }
  return (
    <main className="acceso">
      <form className="panel" onSubmit={enviar}>
        <h1>Contraseña nueva</h1>
        <label>Contraseña nueva<input type="password" required minLength={10} autoComplete="new-password" value={clave} onChange={e => setClave(e.target.value)} /></label>
        <label>Repítela<input type="password" required autoComplete="new-password" value={repetida} onChange={e => setRepetida(e.target.value)} /></label>
        <p className="suave">Mínimo 10 caracteres.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primario" disabled={ocupado}>Guardar contraseña</button>
      </form>
    </main>
  )
}
