import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loginRequest } from '../api/auth'
import Field from '../components/ui/Field'
import Icon from '../components/ui/Icon'
import jahapaMark from '../assets/jahapa-mark.png'
import photo from '../assets/panteon-heroes.webp'
import './LoginPage.css'

export default function LoginPage() {
  const { token, expired, login } = useAuth()
  const { state } = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => { document.title = 'Iniciar sesión · Jahapa Admin' }, [])

  if (token) return <Navigate to={state?.from ?? '/'} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      login(await loginRequest(username, password))
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="login">
      <aside className="login-hero">
        <img src={photo} alt="" className="login-photo" />
        <div className="login-hero-text">
          <p className="login-tagline">Asunción,<br />lugar por lugar.</p>
          <p className="login-caption">Panteón Nacional de los Héroes</p>
          <p className="login-credit">Foto: Chipachyryry · Wikimedia Commons · CC0</p>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-box">
          <div className="login-brand">
            <img src={jahapaMark} alt="" />
            <span>Jahapa</span>
          </div>

          <h1 className="login-title">Panel de administración</h1>
          <p className="login-subtitle">Ingresá para gestionar lugares y rutas.</p>

          {expired && !error && (
            <p className="ui-notice ui-notice--warn" role="status">
              <Icon name="clock" />
              Tu sesión venció. Ingresá de nuevo para seguir.
            </p>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            <Field label="Usuario">
              {props => (
                <input
                  {...props}
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                  readOnly={loading}
                />
              )}
            </Field>

            <Field label="Contraseña">
              {props => (
                <div className="login-password">
                  <input
                    {...props}
                    type={visible ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    readOnly={loading}
                  />
                  <button
                    type="button"
                    className="ui-icon-btn"
                    onClick={() => setVisible(v => !v)}
                    aria-label="Mostrar contraseña"
                    aria-pressed={visible}
                  >
                    <Icon name={visible ? 'eyeOff' : 'eye'} />
                  </button>
                </div>
              )}
            </Field>

            {error && (
              <p className="ui-notice ui-notice--error" role="alert">
                <Icon name="alert" />
                {error}
              </p>
            )}

            <button type="submit" className="ui-btn ui-btn--primary login-submit" disabled={loading}>
              {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
