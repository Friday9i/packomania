import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import './AuthPages.css'

export default function LoginPage() {
  const { login, switchDemo, demoUsers } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('user@demo')
  const [password, setPassword] = useState('demo')
  const [error, setError] = useState('')

  function onSubmit(e) {
    e.preventDefault()
    const res = login(email, password)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setError('')
    navigate(res.user.role === 'manager' ? '/manager' : '/submit')
  }

  return (
    <>
      <SiteNav active="login" />
      <main className="auth-page">
        <h1>Demo login</h1>
        <p className="lede">
          Prototype accounts only — no real email or passwords. Use the header switcher or the
          credentials below.
        </p>
        <div className="cred-cards">
          {Object.values(demoUsers).map((u) => (
            <button
              key={u.id}
              type="button"
              className="cred-card"
              onClick={() => {
                switchDemo(u.id)
                if (u.role === 'visitor') navigate('/')
                else if (u.role === 'manager') navigate('/manager')
                else navigate('/submit')
              }}
            >
              <strong>{u.label}</strong>
              <span>{u.description}</span>
              {u.email ? (
                <code>{u.email} / {u.password}</code>
              ) : (
                <code>No credentials — browse as guest</code>
              )}
            </button>
          ))}
        </div>
        <form className="login-form" onSubmit={onSubmit}>
          <h2>Or sign in with demo credentials</h2>
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" className="btn btn-primary">Sign in</button>
        </form>
      </main>
    </>
  )
}
