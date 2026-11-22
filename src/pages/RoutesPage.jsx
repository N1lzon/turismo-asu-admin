import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createRoute, fetchRoutes } from '../api/routes'
import { fetchPlaces } from '../api/places'
import useResource from '../hooks/useResource'
import { hasCoords, normalize, plural } from '../lib/format'
import RouteMap from '../components/map/RouteMap'
import Dialog from '../components/ui/Dialog'
import Field from '../components/ui/Field'
import Icon from '../components/ui/Icon'
import PageHeader from '../components/ui/PageHeader'
import Pagination from '../components/ui/Pagination'
import { EmptyState, ErrorState, LoadingPage } from '../components/ui/States'
import './RoutesPage.css'

// Cada tarjeta monta un mapa: no conviene mostrar muchas a la vez
const PAGE_SIZE = 9

function RouteCard({ route, placesById }) {
  // GET /admin/routes no trae coordenadas
  const stops = (route.places ?? []).map(p => placesById.get(p.id) ?? p)

  return (
    <li className="ui-card route-card">
      {stops.some(hasCoords) ? (
        <RouteMap stops={stops} preview className="route-card-map" />
      ) : (
        <div className="route-card-map route-card-map--empty">
          <Icon name="route" size={28} />
          {stops.length ? 'Mapa no disponible' : 'Sin paradas todavía'}
        </div>
      )}

      <div className="route-card-body">
        <h2 className="route-card-title">
          <Link to={`/rutas/${route.id}`}>{route.name}</Link>
        </h2>
        <p className="route-card-desc">{route.description || 'Sin descripción'}</p>
        <div className="route-card-meta">
          <span><Icon name="pin" size={14} />{plural(stops.length, 'parada', 'paradas')}</span>
          {route.start_time && <span><Icon name="clock" size={14} />{route.start_time.slice(0, 5)}</span>}
          {route.is_preset && <span className="ui-badge ui-badge--brand">Predefinida</span>}
        </div>
      </div>
    </li>
  )
}

function CreateRouteDialog({ onClose }) {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    setCreating(true)
    try {
      const { id } = await createRoute(token, { name: name.trim() })
      navigate(`/rutas/${id}`)
    } catch (err) {
      setError(err.message)
      setCreating(false)
    }
  }

  return (
    <Dialog title="Nueva ruta" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Nombre" error={error} hint="Después le agregás las paradas.">
          {props => (
            <input
              {...props}
              value={name}
              onChange={e => { setName(e.target.value); setError(null) }}
              placeholder="Ej. Centro histórico"
              data-autofocus
            />
          )}
        </Field>
        <div className="ui-dialog-actions">
          <button type="button" className="ui-btn ui-btn--secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="ui-btn ui-btn--primary" disabled={creating || !name.trim()}>
            {creating ? 'Creando…' : 'Crear ruta'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export default function RoutesPage() {
  const { token } = useAuth()
  const { data, error, reload } = useResource(useCallback(async () => {
    const [routes, places] = await Promise.all([
      fetchRoutes(token),
      // Solo alimenta los mini mapas: si falla, la lista igual sirve
      fetchPlaces(token).catch(() => []),
    ])
    return { routes, placesById: new Map(places.map(p => [p.id, p])) }
  }, [token]))

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)

  const filtered = useMemo(() => {
    const q = normalize(search)
    return (data?.routes ?? []).filter(r => normalize(r.name).includes(q) || normalize(r.description).includes(q))
  }, [data, search])

  if (error) return <ErrorState title="No se pudieron cargar las rutas" error={error} onRetry={reload} />
  if (!data) return <LoadingPage label="Cargando rutas…" />

  const { routes, placesById } = data
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="ui-page">
      <PageHeader
        title="Rutas"
        subtitle={search
          ? `${filtered.length} de ${plural(routes.length, 'ruta', 'rutas')}`
          : plural(routes.length, 'ruta', 'rutas')}
        actions={
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => setCreating(true)}>
            <Icon name="plus" size={16} />
            Nueva ruta
          </button>
        }
      />

      <div className="ui-search routes-search">
        <Icon name="search" size={16} />
        <input
          type="search"
          className="ui-input"
          aria-label="Buscar por nombre o descripción"
          placeholder="Buscar por nombre o descripción…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="ui-card">
          <EmptyState icon="route" title={routes.length ? 'Ninguna ruta coincide' : 'Todavía no hay rutas'}>
            {routes.length ? 'Probá con otra búsqueda.' : 'Creá la primera con “Nueva ruta”.'}
          </EmptyState>
        </div>
      ) : (
        <>
          <ul className="routes-grid">
            {visible.map(route => <RouteCard key={route.id} route={route} placesById={placesById} />)}
          </ul>
          <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} />
        </>
      )}

      {creating && <CreateRouteDialog onClose={() => setCreating(false)} />}
    </div>
  )
}
