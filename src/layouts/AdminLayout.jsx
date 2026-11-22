import { useEffect } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import jahapaMark from '../assets/jahapa-mark.png'
import './AdminLayout.css'

const navItems = [
  { to: '/', end: true, label: 'Inicio', icon: 'home' },
  { to: '/lugares', label: 'Lugares', icon: 'pin' },
  { to: '/rutas', label: 'Rutas', icon: 'route' },
  { to: '/reportes', label: 'Reportes', icon: 'chart' },
  { to: '/pruebas', label: 'Pruebas', icon: 'target' },
]

export default function AdminLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    const current = navItems.find(i => (i.end ? pathname === i.to : pathname.startsWith(i.to)))
    document.title = current ? `${current.label} · Jahapa Admin` : 'Jahapa — Admin'
  }, [pathname])

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>

      <aside className="sidebar">
        <Link to="/" className="sidebar-brand">
          <img src={jahapaMark} alt="" className="sidebar-brand-logo" />
          <span>
            <strong>Jahapa</strong>
            <small>Administración</small>
          </span>
        </Link>

        <nav aria-label="Principal" className="sidebar-nav">
          <ul className="nav-list">
            {navItems.map(({ to, end, label, icon }) => (
              <li key={to}>
                <NavLink to={to} end={end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
                  <Icon name={icon} />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <Link className="nav-item" to="/salir">
            <Icon name="logout" />
            Cerrar sesión
          </Link>
        </div>
      </aside>

      <main id="contenido" className="main-content" tabIndex={-1}>
        <div className="main-inner">
          <Outlet />
        </div>
      </main>

      <ScrollRestoration />
    </div>
  )
}
