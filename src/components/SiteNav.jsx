import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

export default function SiteNav({ active }) {
  const { user, role, switchDemo, demoUsers } = useAuth()

  return (
    <header className="top-chrome">
      <nav className="site-nav" aria-label="Primary">
        <Link to="/" className="brand-mark">
          Packomania
        </Link>
        <div className="nav-links">
          <Link to="/" aria-current={active === 'home' ? 'page' : undefined}>
            Catalogue
          </Link>
          <Link to="/cci" aria-current={active === 'cci' ? 'page' : undefined}>
            Circles in a circle
          </Link>
          {role === 'user' || role === 'manager' ? (
            <Link to="/submit" aria-current={active === 'submit' ? 'page' : undefined}>
              Submit
            </Link>
          ) : null}
          {role === 'user' ? (
            <Link to="/my-submissions" aria-current={active === 'mine' ? 'page' : undefined}>
              My submissions
            </Link>
          ) : null}
          {role === 'manager' ? (
            <Link to="/manager" aria-current={active === 'manager' ? 'page' : undefined}>
              Queue
            </Link>
          ) : null}
          <Link to="/login" aria-current={active === 'login' ? 'page' : undefined}>
            Demo login
          </Link>
        </div>
      </nav>

      <div className="demo-bar" role="group" aria-label="Demo role switcher">
        <span className="demo-bar__label">Demo:</span>
        {Object.values(demoUsers).map((u) => (
          <button
            key={u.id}
            type="button"
            className={`demo-chip${user.id === u.id ? ' is-active' : ''}`}
            onClick={() => switchDemo(u.id)}
          >
            {u.label}
          </button>
        ))}
        <span className="demo-bar__who">
          Signed in as <strong>{user.name}</strong>
          {user.email ? ` (${user.email})` : ''}
        </span>
      </div>
    </header>
  )
}
