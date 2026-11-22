import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CircleMarker, Popup } from 'react-leaflet'
import { useAuth } from '../context/AuthContext'
import { fetchPlaces } from '../api/places'
import { fetchRoutes } from '../api/routes'
import { fetchLastCommit } from '../api/github'
import { API_URL } from '../api/config'
import useResource from '../hooks/useResource'
import { CATEGORIES, getCategory } from '../lib/categories'
import { REQUIREMENTS } from '../lib/completeness'
import { formatNumber, hasCoords, plural } from '../lib/format'
import BaseMap from '../components/map/BaseMap'
import FitBounds from '../components/map/FitBounds'
import CategoryLegend from '../components/map/CategoryLegend'
import Card from '../components/ui/Card'
import Icon from '../components/ui/Icon'
import PageHeader from '../components/ui/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import './DashboardPage.css'

const STATUS_TIMEOUT_MS = 15000

const REPOS = [
  { owner: 'N1lzon', repo: 'turismo-asu-frontend', label: 'Frontend' },
  { owner: 'N1lzon', repo: 'turismo-asu-backend', label: 'Backend' },
  { owner: 'N1lzon', repo: 'turismo-asu-admin', label: 'Admin' },
]

function timeAgo(dateStr) {
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000)
  if (mins < 1) return 'ahora mismo'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  return `hace ${plural(Math.floor(hours / 24), 'día', 'días')}`
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleString('es-PY', { dateStyle: 'medium', timeStyle: 'short' })
}

function Kpi({ to, icon, tone = 'brand', label, value, loading }) {
  return (
    <Link to={to} className="home-kpi ui-card">
      <span className={`home-kpi-icon home-kpi-icon--${tone}`}><Icon name={icon} size={20} /></span>
      <span className="home-kpi-label">{label}</span>
      <span className="home-kpi-value">
        {loading ? <Skeleton height={30} width={60} /> : formatNumber(value)}
      </span>
    </Link>
  )
}

function PlacesMap({ places }) {
  const located = useMemo(() => places.filter(hasCoords), [places])
  const points = useMemo(() => located.map(p => [p.lat, p.lng]), [located])

  return (
    <BaseMap className="home-map" preferCanvas>
      <FitBounds points={points} />
      {located.map(p => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={6}
          pathOptions={{ color: '#fff', weight: 1.5, fillColor: getCategory(p.category).color, fillOpacity: 0.95 }}
        >
          <Popup>
            <Link to={`/lugares/${p.id}`}>{p.name}</Link>
          </Popup>
        </CircleMarker>
      ))}
    </BaseMap>
  )
}

function Completeness({ places }) {
  if (!places.length) return <EmptyState icon="pin" title="Todavía no hay lugares" />

  const complete = places.filter(p => REQUIREMENTS.every(r => r.test(p))).length
  // floor: con algo pendiente nunca debe decir 100%
  const percent = Math.floor((complete / places.length) * 100)

  return (
    <>
      <p className="home-complete">
        <strong>{percent}%</strong>
        <span>{formatNumber(complete)} de {plural(places.length, 'lugar tiene', 'lugares tienen')} todos los datos</span>
      </p>

      <ul className="home-gaps">
        {REQUIREMENTS.map(({ key, label, test }) => {
          const missing = places.filter(p => !test(p)).length
          return (
            <li key={key}>
              <Link to={`/lugares?falta=${key}`} className="home-gap">
                <span>{label}</span>
                <span className="home-gap-count">
                  {missing ? `${plural(missing, 'pendiente', 'pendientes')}` : 'Completo'}
                  <Icon name="right" size={14} />
                </span>
                <span className="home-gap-track">
                  <span style={{ width: `${((places.length - missing) / places.length) * 100}%` }} />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function BackendStatus({ health, loading, onRefresh }) {
  let tone = 'checking'
  let label = 'Verificando…'
  if (!loading && health) {
    // Responder con error no es lo mismo que estar en línea
    if (!health.error) [tone, label] = ['online', 'En línea']
    else if (health.error.status) [tone, label] = ['degraded', `Responde con error ${health.error.status}`]
    else [tone, label] = ['offline', 'Sin conexión']
  }

  return (
    <div className="home-status">
      <p className="home-status-row" role="status">
        <span className={`home-status-dot home-status-dot--${tone}`} />
        <strong>{label}</strong>
        {tone === 'online' && <span className="home-status-latency">{health.latency} ms</span>}
      </p>
      <code className="home-status-url">{API_URL}</code>
      {health && (
        <p className="home-meta">
          Verificado a las {health.checkedAt.toLocaleTimeString('es-PY', { timeStyle: 'short' })}
        </p>
      )}
      <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={onRefresh} disabled={loading}>
        <Icon name="refresh" size={14} />
        Actualizar
      </button>
    </div>
  )
}

function RepoRow({ owner, repo, label }) {
  const { data: commit, error } = useResource(useCallback(() => fetchLastCommit(owner, repo), [owner, repo]))

  return (
    <li className="home-repo">
      <a className="home-repo-name" href={`https://github.com/${owner}/${repo}`} target="_blank" rel="noopener noreferrer">
        {label}
        <Icon name="external" size={12} />
      </a>
      {error ? (
        <span className="home-meta">No se pudo consultar GitHub</span>
      ) : !commit ? (
        <Skeleton height={34} />
      ) : (
        <div className="home-commit">
          <a href={commit.url} target="_blank" rel="noopener noreferrer">{commit.message}</a>
          <span className="home-meta" title={formatDate(commit.date)}>
            <code>{commit.sha}</code> · {commit.author} · {timeAgo(commit.date)}
          </span>
        </div>
      )}
    </li>
  )
}

export default function DashboardPage() {
  const { token } = useAuth()

  // La misma consulta que llena la página sirve para medir el backend
  const { data: health, loading, reload } = useResource(useCallback(async () => {
    const start = performance.now()
    try {
      const places = await fetchPlaces(token, { timeout: STATUS_TIMEOUT_MS })
      return { places, latency: Math.round(performance.now() - start), checkedAt: new Date() }
    } catch (error) {
      return { error, checkedAt: new Date() }
    }
  }, [token]))
  const routes = useResource(useCallback(() => fetchRoutes(token), [token]))

  const places = health?.places

  function refresh() {
    reload()
    routes.reload()
  }

  return (
    <div className="ui-page">
      <PageHeader title="Inicio" subtitle="El contenido de Jahapa de un vistazo" />

      <div className="home-kpis">
        <Kpi to="/lugares" icon="pin" label="Todos los lugares" value={places?.length} loading={!health} />
        {CATEGORIES.map(c => (
          <Kpi
            key={c.key}
            to={`/lugares?categoria=${c.key}`}
            icon={c.icon}
            tone={c.key}
            label={c.label}
            value={places?.filter(p => p.category === c.key).length}
            loading={!health}
          />
        ))}
        <Kpi to="/rutas" icon="route" label="Rutas" value={routes.data?.length} loading={routes.loading && !routes.data} />
      </div>

      {health?.error ? (
        <ErrorState title="No se pudieron cargar los lugares" error={health.error} onRetry={refresh} />
      ) : (
        <div className="home-main">
          <Card title="Lugares en el mapa" action={<CategoryLegend />}>
            {places ? <PlacesMap places={places} /> : <Skeleton height={340} />}
          </Card>
          <Card title="Datos por completar" subtitle="Tocá un dato para ver qué lugares faltan">
            {places ? <Completeness places={places} /> : <Skeleton height={340} />}
          </Card>
        </div>
      )}

      <div className="home-system">
        <Card title="Estado del backend">
          <BackendStatus health={health} loading={loading} onRefresh={refresh} />
        </Card>
        <Card title="Últimos commits">
          <ul className="home-repos">
            {REPOS.map(r => <RepoRow key={r.repo} {...r} />)}
          </ul>
        </Card>
      </div>
    </div>
  )
}
